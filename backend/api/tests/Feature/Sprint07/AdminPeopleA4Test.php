<?php

// S07-TC-251 a 265 · Fase A4 del panel del administrador (Personas): Usuarios con filtros, orden, pestañas y teléfono
// enmascarado (D-127, Ley 29733); bandeja de Verificación con pestañas, vista previa segura y nota de 10 a 500
// caracteres; Desempeño de técnicos de 30 días (D-126 con los umbrales de D-118), y los 403 de cada endpoint nuevo.
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Factories\ClientProfileFactory;
use Database\Factories\MediaFileFactory;
use Database\Factories\TechnicianDocumentFactory;
use Database\Factories\TechnicianProfileFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\Sprint01;
use Tests\Support\Sprint02;
use Tests\Support\Sprint04;

uses(RefreshDatabase::class);

const S07A4_SECRET = 'discapacidad visual severa (dato sintético que nunca debe salir)';

beforeEach(function () {
    Sprint04::boot($this);
    // Después de la versión 4 de las reglas (D-121, 2026-11-24), que trae los umbrales de D-118.
    $this->travelTo(CarbonImmutable::parse('2026-12-01 15:00:00', 'UTC'));
    Storage::fake('local');
    $this->admin = Sprint02::admin();
});

/** Cliente con plan, distrito, teléfono y preferencias de accesibilidad sintéticas (dato sensible que no debe salir). */
function s07a4Client(string $name, string $plan = 'free', string $district = 'HUANCAYO', ?string $phone = '987654321'): User
{
    $profile = ClientProfileFactory::new()->create(['district_id' => Sprint04::district($district), 'plan' => $plan,
        'plan_since' => $plan === 'premium' ? now()->subDays(3) : null, 'default_address' => 'Jr. Sintético 123, puerta verde',
        'accessibility_prefs' => json_encode(['note' => S07A4_SECRET])]);
    $profile->user->forceFill(['name' => $name, 'phone' => $phone, 'accessibility_prefs' => json_encode(['note' => S07A4_SECRET])])->save();

    return $profile->user->refresh();
}

/** Oferta decidida de un técnico en una solicitud propia, hace $daysAgo días, respondida en $minutes minutos. */
function s07a4Offer(int $technicianId, string $status, int $daysAgo, ?int $minutes = 4, array $request = []): int
{
    $at = CarbonImmutable::now()->subDays($daysAgo);
    $service = Sprint04::sentRequest($request + ['submitted_at' => $at, 'created_at' => $at]);
    $run = DB::table('matching_runs')->insertGetId(['request_id' => $service->id, 'search_generation' => 1, 'attempt_no' => 1,
        'run_trigger' => 'submission', 'rule_version_id' => $service->rule_version_id, 'algorithm_version' => 'test', 'status' => 'completed',
        'started_at' => $at]);
    $round = DB::table('offer_rounds')->insertGetId(['request_id' => $service->id, 'matching_run_id' => $run, 'search_generation' => 1,
        'round_no' => 1, 'kind' => 'automatic', 'status' => 'closed', 'opened_at' => $at, 'expires_at' => $at->addMinutes(10),
        'closed_at' => $at->addMinutes(10)]);

    return DB::table('offers')->insertGetId(['round_id' => $round, 'request_id' => $service->id, 'technician_id' => $technicianId,
        'status' => $status, 'available_at' => $at, 'expires_at' => $at->addMinutes(10),
        'responded_at' => in_array($status, ['accepted', 'rejected'], true) ? $at->addMinutes($minutes) : null,
        'reference_fee_snapshot' => '80.00', 'created_at' => $at, 'updated_at' => $at]);
}

/** Participación del técnico en la solicitud de la oferta, terminada o cancelada $daysAgo días atrás. */
function s07a4Job(int $offerId, string $outcome, int $daysAgo): void
{
    $offer = DB::table('offers')->find($offerId);
    $at = CarbonImmutable::now()->subDays($daysAgo);
    DB::table('participations')->insert(['request_id' => $offer->request_id, 'technician_id' => $offer->technician_id, 'offer_id' => $offerId,
        'slot' => 'primary', 'status' => $outcome === 'completed' ? 'completed' : 'cancelled', 'reference_fee_snapshot' => '80.00',
        'assigned_at' => $at->subHours(3), 'completed_at' => $outcome === 'completed' ? $at : null]);
    DB::table('service_requests')->where('id', $offer->request_id)->update($outcome === 'completed'
        ? ['status' => 'completed', 'closed_at' => $at]
        : ['status' => 'cancelled', 'cancelled_at' => $at, 'cancellation_reason_code' => 'solved']);
}

/** Técnico por revisar con un documento PNG sintético y su pedido de verificación hace $hours horas. */
function s07a4Pending(string $name, int $hours, string $mime = 'image/png'): object
{
    $technician = Sprint02::readyTechnician();
    DB::table('technician_profiles')->where('id', $technician->id)->update(['display_name' => $name]);
    DB::table('audit_entries')->insert(['actor_id' => $technician->user_id, 'actor_kind' => 'user', 'action' => 'technician.verification_requested',
        'subject_type' => 'technician_profile', 'subject_id' => $technician->id, 'reason' => 'Pidió la verificación.',
        'correlation_id' => (string) Str::uuid(), 'occurred_at' => now()->subHours($hours)]);
    $document = DB::table('technician_documents')->where('technician_id', $technician->id)->first();
    $content = $mime === 'image/png' ? base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==') : "%PDF-1.4\n%%EOF\n";
    $media = DB::table('media_files')->find($document->media_id);
    Storage::disk($media->disk)->put($media->storage_key, $content);
    DB::table('media_files')->where('id', $media->id)->update(['mime_type' => $mime, 'byte_size' => strlen($content), 'sha256' => hash('sha256', $content)]);

    return DB::table('technician_profiles')->find($technician->id);
}

/** Administrador sin un permiso (se le quita al rol y se crea otro administrador). */
function s07a4Without(string $permission): User
{
    Sprint02::revokeFromAdminRole($permission);

    return Sprint02::admin();
}

describe('Usuarios', function () {
    it('S07-TC-251 el listado filtra por plan, ordena por nombre, cuenta por rol y enmascara el teléfono [D-127]', function () {
        s07a4Client('Zoila Premium', 'premium');
        s07a4Client('Adela Free', 'free', 'EL-TAMBO', '912345678');
        s07a4Client('Beto Premium', 'premium', 'CHILCA', null);
        Sprint04::technician();
        $this->actingAs($this->admin);

        $premium = $this->getJson('/api/v1/admin/users?plan=premium&sort=name&dir=asc')->assertOk()->json('data');
        expect(array_column($premium['items'], 'name'))->toBe(['Beto Premium', 'Zoila Premium'])
            ->and($premium['total'])->toBe(2)
            ->and($premium['items'][1])->toMatchArray(['plan' => 'premium', 'phone_masked' => '••• ••• 321'])
            ->and($premium['items'][0]['phone_masked'])->toBeNull()
            ->and($premium['items'][1])->not->toHaveKey('phone')
            ->and($premium['role_counts'])->toMatchArray(['client' => 2, 'technician' => 0]);

        $desc = $this->getJson('/api/v1/admin/users?role=client&sort=name&dir=desc')->assertOk()->json('data');
        expect(array_column($desc['items'], 'name'))->toBe(['Zoila Premium', 'Beto Premium', 'Adela Free'])
            ->and($desc['role_counts'])->toMatchArray(['client' => 3, 'technician' => 1, 'admin' => 1]);
        expect($this->getJson('/api/v1/admin/users?plan=free')->json('data.items.0'))->toMatchArray(['name' => 'Adela Free', 'plan' => 'free']);
        $this->getJson('/api/v1/admin/users?plan=gold')->assertUnprocessable();
        $this->getJson('/api/v1/admin/users?sort=email')->assertUnprocessable();
    });

    it('S07-TC-252 el detalle no trae la dirección de referencia y ninguna respuesta de Usuarios expone una discapacidad [D-127, Ley 29733]', function () {
        $client = s07a4Client('Rosa Sintética', 'premium');
        $technician = Sprint04::technician();
        DB::table('users')->where('id', $technician->user_id)->update(['accessibility_prefs' => json_encode(['note' => S07A4_SECRET])]);
        $this->actingAs($this->admin);

        $detail = $this->getJson("/api/v1/admin/users/{$client->id}")->assertOk()->json('data');
        expect($detail['client'])->not->toHaveKey('reference_address')->toMatchArray(['plan' => 'premium'])
            ->and($detail['user'])->toMatchArray(['email' => $client->email, 'phone_masked' => '••• ••• 321', 'district' => ['id' => Sprint04::district(), 'name' => 'Huancayo']])
            ->and($detail['user'])->not->toHaveKey('phone');

        $urls = ['/api/v1/admin/users', "/api/v1/admin/users/{$client->id}", "/api/v1/admin/users/{$technician->user_id}",
            "/api/v1/admin/users/{$client->id}/activity", "/api/v1/admin/users/{$client->id}/requests",
            "/api/v1/admin/users/{$technician->user_id}/offers", "/api/v1/admin/users/{$client->id}/audit"];
        foreach ($urls as $url) {
            $body = $this->getJson($url)->assertOk()->getContent();
            expect($body)->not->toContain('accessibility')->not->toContain('discapacidad')->not->toContain('Jr. Sintético', $url);
        }
    });

    it('S07-TC-253 «Mostrar» devuelve el teléfono sin caché y lo audita como user.phone_revealed [D-127]', function () {
        $client = s07a4Client('Rosa Sintética');
        $silent = s07a4Client('Sin Teléfono', 'free', 'HUANCAYO', null);
        $this->actingAs($this->admin);

        $response = $this->postJson("/api/v1/admin/users/{$client->id}/phone-reveal")->assertOk()->assertJsonPath('data.phone', '987654321');
        expect($response->headers->get('Cache-Control'))->toContain('no-store');
        $this->assertDatabaseHas('audit_entries', ['action' => 'user.phone_revealed', 'actor_id' => $this->admin->id,
            'subject_type' => 'user', 'subject_id' => $client->id, 'permission_used' => 'users.manage']);
        $this->postJson("/api/v1/admin/users/{$silent->id}/phone-reveal")->assertOk()->assertJsonPath('data.phone', null);
        expect(DB::table('audit_entries')->where('action', 'user.phone_revealed')->count())->toBe(1);
        $this->postJson('/api/v1/admin/users/999999/phone-reveal')->assertNotFound();
    });

    it('S07-TC-254 la pestaña Actividad lista solo lo que hizo la propia cuenta, paginado y sin otros datos', function () {
        $client = s07a4Client('Rosa Sintética');
        $other = s07a4Client('Otra Persona');
        foreach ([[$client, 'auth.password_changed', 5], [$client, 'auth.sessions_revoked', 2], [$other, 'auth.password_changed', 1],
            [$this->admin, 'user.updated', 1]] as [$actor, $action, $days]) {
            DB::table('audit_entries')->insert(['actor_id' => $actor->id, 'actor_kind' => 'user', 'action' => $action, 'subject_type' => 'user',
                'subject_id' => $client->id, 'reason' => 'Sintético.', 'correlation_id' => (string) Str::uuid(), 'occurred_at' => now()->subDays($days)]);
        }
        $this->actingAs($this->admin);

        $page = $this->getJson("/api/v1/admin/users/{$client->id}/activity?per_page=1")->assertOk()->json('data');
        expect($page['total'])->toBe(2)->and($page['items'])->toHaveCount(1)
            ->and($page['items'][0])->toBe(['action' => 'auth.sessions_revoked', 'occurred_at' => now()->subDays(2)->toISOString()]);
        expect($this->getJson("/api/v1/admin/users/{$client->id}/activity?per_page=1&page=2")->json('data.items.0.action'))->toBe('auth.password_changed');
    });

    it('S07-TC-255 la pestaña Solicitudes pagina las del cliente y responde 422 para un técnico', function () {
        $client = s07a4Client('Rosa Sintética');
        $clientId = (int) DB::table('client_profiles')->where('user_id', $client->id)->value('id');
        foreach ([3, 2, 1] as $days) {
            Sprint04::sentRequest(['client_id' => $clientId, 'created_at' => now()->subDays($days), 'status' => 'expired']);
        }
        Sprint04::sentRequest();
        $technician = Sprint04::technician();
        $this->actingAs($this->admin);

        $page = $this->getJson("/api/v1/admin/users/{$client->id}/requests?per_page=2")->assertOk()->json('data');
        expect($page['total'])->toBe(3)->and($page['items'])->toHaveCount(2)
            ->and($page['items'][0])->toHaveKeys(['id', 'status', 'subcategory', 'district', 'created_at'])
            ->and($page['items'][0]['created_at'])->toBe(now()->subDays(1)->toISOString())
            ->and($page['items'][0])->not->toHaveKey('address');
        $this->getJson("/api/v1/admin/users/{$technician->user_id}/requests")->assertUnprocessable()->assertJsonPath('error.code', 'USER_NOT_CLIENT');
    });

    it('S07-TC-256 la pestaña Ofertas pagina las del técnico con su tiempo de respuesta y responde 422 para un cliente', function () {
        $technician = Sprint04::technician();
        s07a4Offer($technician->id, 'accepted', 3, 6);
        s07a4Offer($technician->id, 'expired', 1);
        $client = s07a4Client('Rosa Sintética');
        $this->actingAs($this->admin);

        $items = $this->getJson("/api/v1/admin/users/{$technician->user_id}/offers")->assertOk()->json('data.items');
        expect($items)->toHaveCount(2)
            ->and($items[0])->toMatchArray(['status' => 'expired', 'response_minutes' => null])
            ->and($items[1])->toMatchArray(['status' => 'accepted', 'response_minutes' => 6])
            ->and($items[1])->toHaveKeys(['id', 'request_id', 'subcategory', 'district', 'available_at', 'responded_at']);
        $this->getJson("/api/v1/admin/users/{$client->id}/offers")->assertUnprocessable()->assertJsonPath('error.code', 'USER_NOT_TECHNICIAN');
    });

    it('S07-TC-257 la pestaña Auditoría une lo hecho sobre la cuenta y sobre su perfil de técnico, con actor y motivo', function () {
        $technician = Sprint04::technician();
        foreach ([['user', $technician->user_id, 'user.blocked', 3], ['technician_profile', $technician->id, 'technician.suspended', 2],
            ['user', 999, 'user.updated', 1]] as [$type, $id, $action, $days]) {
            DB::table('audit_entries')->insert(['actor_id' => $this->admin->id, 'actor_kind' => 'user', 'action' => $action, 'subject_type' => $type,
                'subject_id' => $id, 'reason' => "Motivo de $action.", 'correlation_id' => (string) Str::uuid(), 'occurred_at' => now()->subDays($days)]);
        }
        $this->actingAs($this->admin);

        $page = $this->getJson("/api/v1/admin/users/{$technician->user_id}/audit")->assertOk()->json('data');
        expect($page['total'])->toBe(2)
            ->and($page['items'][0])->toBe(['action' => 'technician.suspended', 'reason' => 'Motivo de technician.suspended.',
                'actor' => 'Administración de prueba', 'occurred_at' => now()->subDays(2)->toISOString()])
            ->and($page['items'][1]['action'])->toBe('user.blocked');
    });
});

describe('Verificación de técnicos', function () {
    it('S07-TC-258 la bandeja tiene pestañas con contador y ordena por antigüedad del pedido', function () {
        $new = s07a4Pending('Técnico reciente', 2);
        $old = s07a4Pending('Técnico antiguo', 50);
        $observed = TechnicianProfileFactory::new()->create(['display_name' => 'Técnico observado', 'verification_status' => 'rejected']);
        DB::table('technician_reviews')->insert(['technician_id' => $observed->id, 'reviewer_id' => $this->admin->id, 'decision' => 'reject',
            'reason' => 'Falta el certificado vigente.', 'checklist' => '{}', 'reviewed_at' => now()->subHours(5)]);
        $approved = Sprint04::technician();
        $suspended = Sprint04::technician(['profile' => ['status' => 'suspended']]);
        $this->actingAs($this->admin);

        $pending = $this->getJson('/api/v1/admin/technicians?tab=pending')->assertOk()->json('data');
        expect($pending['tab_counts'])->toBe(['pending' => 2, 'observed' => 1, 'approved' => 2])
            ->and(array_column($pending['items'], 'id'))->toBe([$old->id, $new->id])
            ->and($pending['items'][0])->toMatchArray(['display_name' => 'Técnico antiguo', 'waiting_since' => now()->subHours(50)->toISOString(),
                'documents_count' => 1]);
        $observedTab = $this->getJson('/api/v1/admin/technicians?tab=observed')->json('data.items');
        expect($observedTab)->toHaveCount(1)
            ->and($observedTab[0])->toMatchArray(['id' => $observed->id, 'last_review_reason' => 'Falta el certificado vigente.',
                'waiting_since' => now()->subHours(5)->toISOString()]);
        $approvedTab = $this->getJson('/api/v1/admin/technicians?tab=approved')->json('data.items');
        expect(collect($approvedTab)->pluck('status', 'id')->all())->toEqual([$approved->id => 'active', $suspended->id => 'suspended']);
        $this->getJson('/api/v1/admin/technicians?tab=otros')->assertUnprocessable();
        // Contrato anterior: ?status= sigue devolviendo la lista simple.
        expect($this->getJson('/api/v1/admin/technicians?status=pending')->json('data'))->toHaveCount(2);
    });

    it('S07-TC-259 la vista previa sirve el documento en línea con cabeceras seguras y audita cada vista', function () {
        $technician = s07a4Pending('Técnico con imagen', 3);
        $document = DB::table('technician_documents')->where('technician_id', $technician->id)->first();
        $this->actingAs($this->admin);

        $response = $this->get("/api/v1/admin/technicians/{$technician->id}/documents/{$document->id}/preview")->assertOk();
        expect($response->headers->get('Content-Type'))->toBe('image/png')
            ->and($response->headers->get('Content-Disposition'))->toStartWith('inline')
            ->and($response->headers->get('Content-Security-Policy'))->toContain('sandbox')->toContain("default-src 'none'")
            ->and($response->headers->get('X-Content-Type-Options'))->toBe('nosniff')
            ->and($response->headers->get('Cache-Control'))->toContain('no-store')
            ->and($response->streamedContent())->toStartWith("\x89PNG");
        $this->assertDatabaseHas('audit_entries', ['action' => 'technician.document_viewed', 'actor_id' => $this->admin->id,
            'subject_type' => 'technician_document', 'subject_id' => $document->id, 'permission_used' => 'technicians.verify']);
        $card = $this->getJson("/api/v1/admin/technicians/{$technician->id}")->json('data.documents.0');
        expect($card)->toMatchArray(['mime_type' => 'image/png', 'preview_url' => url("/api/v1/admin/technicians/{$technician->id}/documents/{$document->id}/preview")]);
    });

    it('S07-TC-260 la vista previa responde 404 con el documento de otro técnico, uno inexistente o uno retirado', function () {
        $one = s07a4Pending('Técnico uno', 3);
        $two = s07a4Pending('Técnico dos', 4);
        $document = DB::table('technician_documents')->where('technician_id', $two->id)->first();
        $this->actingAs($this->admin);

        $this->get("/api/v1/admin/technicians/{$one->id}/documents/{$document->id}/preview")->assertNotFound();
        $this->get("/api/v1/admin/technicians/{$one->id}/documents/999999/preview")->assertNotFound();
        DB::table('media_files')->where('id', $document->media_id)->update(['retired_at' => now()]);
        $this->get("/api/v1/admin/technicians/{$two->id}/documents/{$document->id}/preview")->assertNotFound();
        expect(DB::table('audit_entries')->where('action', 'technician.document_viewed')->count())->toBe(0);
    });

    it('S07-TC-261 la nota de aprobar u observar tiene de 10 a 500 caracteres', function () {
        $this->actingAs($this->admin);
        foreach ([[9, 422], [501, 422], [10, 201]] as [$length, $status]) {
            $technician = s07a4Pending("Técnico $length", 3);
            $this->postJson("/api/v1/admin/technicians/{$technician->id}/reviews", ['decision' => 'reject',
                'reason' => str_repeat('n', $length), 'expected_version' => $technician->version])->assertStatus($status);
        }
        $technician = s07a4Pending('Técnico 500', 3);
        $this->postJson("/api/v1/admin/technicians/{$technician->id}/reviews", ['decision' => 'approve',
            'reason' => str_repeat('a', 500), 'expected_version' => $technician->version])->assertCreated();
    });

    it('S07-TC-262 al observar se notifica al técnico, se audita y bajan el contador de la pestaña y el del menú', function () {
        $technician = s07a4Pending('Técnico por observar', 3);
        s07a4Pending('Técnico que sigue', 2);
        $this->actingAs($this->admin);
        expect($this->getJson('/api/v1/admin/dashboard')->json('data.badges.verification_pending'))->toBe(2);

        $this->postJson("/api/v1/admin/technicians/{$technician->id}/reviews", ['decision' => 'reject',
            'reason' => 'La foto del certificado no se lee (sintético).', 'expected_version' => $technician->version])->assertCreated();
        expect($this->getJson('/api/v1/admin/technicians?tab=pending')->json('data.tab_counts'))->toBe(['pending' => 1, 'observed' => 1, 'approved' => 0])
            ->and($this->getJson('/api/v1/admin/dashboard')->json('data.badges.verification_pending'))->toBe(1);
        $this->assertDatabaseHas('notifications', ['user_id' => $technician->user_id, 'type' => 'technician.verification.rejected']);
        $this->assertDatabaseHas('audit_entries', ['action' => 'technician.review', 'subject_id' => $technician->id,
            'reason' => 'La foto del certificado no se lee (sintético).']);
    });
});

describe('Desempeño de técnicos', function () {
    it('S07-TC-263 calcula aceptación, respuesta, vencidas, cancelaciones y completados de 30 días; la señal usa D-118 y no las cancelaciones [D-126]', function () {
        $good = Sprint04::technician(['profile' => ['display_name' => 'Técnico Bueno']]);
        foreach ([2, 4, 6, 8] as $index => $minutes) {
            $offer = s07a4Offer($good->id, 'accepted', $index + 1, $minutes);
            s07a4Job($offer, $index < 2 ? 'cancelled' : 'completed', $index + 1);
        }
        s07a4Offer($good->id, 'rejected', 6, 10);
        s07a4Offer($good->id, 'accepted', 31, 1); // fuera de la ventana
        $low = Sprint04::technician(['profile' => ['display_name' => 'Técnico Bajo']]);
        foreach (['accepted', 'rejected', 'rejected', 'expired', 'expired'] as $index => $status) {
            s07a4Offer($low->id, $status, $index + 1, 3);
        }
        $edge = Sprint04::technician(['profile' => ['display_name' => 'Técnico Borde']]);
        foreach (['accepted', 'accepted', 'rejected', 'rejected', 'rejected'] as $index => $status) {
            s07a4Offer($edge->id, $status, $index + 1, 5);
        }
        $quiet = Sprint04::technician(['profile' => ['display_name' => 'Técnico Sin Ofertas']]);
        $this->actingAs($this->admin);

        $data = $this->getJson('/api/v1/admin/technicians/performance')->assertOk()->json('data');
        $rows = collect($data['items'])->keyBy('technician_id');
        expect($data)->toMatchArray(['days' => 30, 'thresholds' => ['min_offers' => 5, 'acceptance_percent' => 40, 'expired_offers' => 3]])
            ->and($rows[$good->id])->toMatchArray(['name' => 'Técnico Bueno', 'user_id' => $good->user_id, 'offers' => 5, 'accepted' => 4,
                'acceptance_percent' => 80, 'avg_response_minutes' => 6.0, 'expired' => 0, 'cancellations' => 2, 'completed' => 2, 'alert' => false])
            ->and($rows[$low->id])->toMatchArray(['offers' => 5, 'acceptance_percent' => 20, 'expired' => 2, 'alert' => true,
                'alert_reasons' => ['acceptance']])
            ->and($rows[$edge->id])->toMatchArray(['acceptance_percent' => 40, 'alert' => false])
            ->and($rows[$quiet->id])->toMatchArray(['offers' => 0, 'acceptance_percent' => null, 'avg_response_minutes' => null, 'alert' => false]);
    });

    it('S07-TC-264 ordena, filtra solo las alertas, marca 3 vencidas y queda vacío sin técnicos', function () {
        $this->actingAs($this->admin);
        expect($this->getJson('/api/v1/admin/technicians/performance')->assertOk()->json('data.items'))->toBe([]);

        $expired = Sprint04::technician(['profile' => ['display_name' => 'Técnico Vencidas']]);
        foreach (['accepted', 'accepted', 'expired', 'expired', 'expired'] as $index => $status) {
            s07a4Offer($expired->id, $status, $index + 1);
        }
        $fine = Sprint04::technician(['profile' => ['display_name' => 'Técnico Al Día']]);
        foreach (range(1, 5) as $day) {
            s07a4Offer($fine->id, 'accepted', $day, 2);
        }
        $alerts = $this->getJson('/api/v1/admin/technicians/performance?alert=1')->json('data.items');
        expect(array_column($alerts, 'technician_id'))->toBe([$expired->id])
            ->and($alerts[0]['alert_reasons'])->toBe(['expired']);
        $sorted = $this->getJson('/api/v1/admin/technicians/performance?sort=acceptance&dir=desc')->json('data.items');
        expect(array_column($sorted, 'name'))->toBe(['Técnico Al Día', 'Técnico Vencidas']);
        $this->getJson('/api/v1/admin/technicians/performance?sort=salario')->assertUnprocessable();
    });
});

it('S07-TC-265 cliente, técnico y administradores sin el permiso reciben 403 en cada endpoint nuevo', function () {
    $client = s07a4Client('Rosa Sintética');
    $technician = s07a4Pending('Técnico Bloqueado', 2);
    $document = DB::table('technician_documents')->where('technician_id', $technician->id)->value('id');
    $users = [['GET', '/api/v1/admin/users?plan=premium'], ['POST', "/api/v1/admin/users/{$client->id}/phone-reveal"],
        ['GET', "/api/v1/admin/users/{$client->id}/activity"], ['GET', "/api/v1/admin/users/{$client->id}/requests"],
        ['GET', "/api/v1/admin/users/{$technician->user_id}/offers"], ['GET', "/api/v1/admin/users/{$client->id}/audit"]];
    $verify = [['GET', '/api/v1/admin/technicians?tab=pending'], ['GET', "/api/v1/admin/technicians/{$technician->id}/documents/$document/preview"],
        ['GET', '/api/v1/admin/technicians/performance']];
    $noUsers = s07a4Without('users.manage');
    foreach ([$client, Sprint04::technician()->user, $noUsers] as $actor) {
        Sprint01::forgetSession();
        $this->actingAs($actor);
        foreach ($users as [$method, $url]) {
            $this->json($method, $url)->assertForbidden();
        }
    }
    $noVerify = s07a4Without('technicians.verify');
    foreach ([$client, $noVerify] as $actor) {
        Sprint01::forgetSession();
        $this->actingAs($actor);
        foreach ($verify as [$method, $url]) {
            $this->json($method, $url)->assertForbidden();
        }
    }
    expect(DB::table('audit_entries')->whereIn('action', ['user.phone_revealed', 'technician.document_viewed'])->count())->toBe(0);
});

it('S07-TC-269 la demo deja técnicos por revisar, observados y aprobados con documentos de demostración, y desempeño alto y bajo', function () {
    $password = Str::password(20);
    $name = Database\Seeders\DemoSeeder::PASSWORD_VARIABLE;
    putenv("$name=$password");
    $_ENV[$name] = $_SERVER[$name] = $password;
    app()['env'] = 'local';
    Storage::fake('public');
    $this->seed(Database\Seeders\DemoSeeder::class);
    $this->seed(Database\Seeders\DemoSeeder::class); // idempotente
    $this->actingAs(User::query()->where('email', 'demo-admin@example.test')->sole());

    $counts = $this->getJson('/api/v1/admin/technicians?tab=pending')->assertOk()->json('data.tab_counts');
    expect($counts['pending'])->toBeGreaterThanOrEqual(3)->and($counts['observed'])->toBeGreaterThanOrEqual(2)
        ->and($counts['approved'])->toBeGreaterThanOrEqual(3);
    $pending = $this->getJson('/api/v1/admin/technicians?tab=pending')->json('data.items');
    $mimes = [];
    foreach ($pending as $technician) {
        foreach ($this->getJson("/api/v1/admin/technicians/{$technician['id']}")->json('data.documents') as $document) {
            $body = $this->get($document['preview_url'])->assertOk()->streamedContent();
            $mimes[] = $document['mime_type'];
            if ($document['mime_type'] === 'application/pdf') {
                expect($body)->toContain('DOCUMENTO DE DEMOSTRACI');
            } else {
                expect($body)->toStartWith("\x89PNG")->toContain('DOCUMENTO DE DEMOSTRACI');
            }
        }
    }
    expect(array_unique($mimes))->toContain('application/pdf')->toContain('image/png');
    expect(collect($this->getJson('/api/v1/admin/technicians?tab=observed')->json('data.items'))->pluck('last_review_reason')->filter()->count())
        ->toBeGreaterThanOrEqual(2);

    $rows = collect($this->getJson('/api/v1/admin/technicians/performance')->json('data.items'))->where('offers', '>=', 5);
    expect($rows->where('alert', true)->count())->toBeGreaterThanOrEqual(2)
        ->and($rows->where('alert', false)->count())->toBeGreaterThanOrEqual(2);
    expect(DB::table('users')->where('email', 'like', 'demo-%')->where('email', 'not like', '%@example.test')->count())->toBe(0);
});
