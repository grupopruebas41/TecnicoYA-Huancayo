<?php

// S07-TC-266 a 268 · Fase A4 sobre SQLite (base local database\local.sqlite): Usuarios con filtros, orden y pestañas, la
// bandeja de Verificación con su vista previa y Desempeño de técnicos responden igual que sobre MySQL. Conexión SQLite en
// memoria aparte (como S07-TC-209); grupo «sqlite»: corre en su paso propio de la CI.
use Carbon\CarbonImmutable;
use Database\Factories\ClientProfileFactory;
use Database\Seeders\AuthorizationSeeder;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\DistrictSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\Sprint01;
use Tests\Support\Sprint02;
use Tests\Support\Sprint04;

uses(RefreshDatabase::class)->group('sqlite');

const S07A4_SQLITE = 'sqlite_personas';

beforeEach(function () {
    $this->defaultConnection = config('database.default');
    config(['database.connections.'.S07A4_SQLITE => ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '', 'foreign_key_constraints' => true]]);
    DB::purge(S07A4_SQLITE);
    Artisan::call('migrate', ['--database' => S07A4_SQLITE, '--force' => true]);
    DB::setDefaultConnection(S07A4_SQLITE);
    $this->seed([AuthorizationSeeder::class, CatalogSeeder::class, DistrictSeeder::class]);
    $this->travelTo(CarbonImmutable::parse('2026-12-01 15:00:00', 'UTC'));
    Sprint01::actAsSpa($this);
    Storage::fake('local');
});

afterEach(function () {
    DB::setDefaultConnection($this->defaultConnection);
    DB::purge(S07A4_SQLITE);
});

/** Oferta decidida hace $daysAgo días en una solicitud propia, con ronda y corrida armadas a mano. */
function s07a4SqliteOffer(int $technicianId, string $status, int $daysAgo, int $minutes = 4): void
{
    $at = CarbonImmutable::now()->subDays($daysAgo);
    $request = Sprint04::sentRequest(['submitted_at' => $at, 'created_at' => $at]);
    $run = DB::table('matching_runs')->insertGetId(['request_id' => $request->id, 'search_generation' => 1, 'attempt_no' => 1,
        'run_trigger' => 'submission', 'rule_version_id' => $request->rule_version_id, 'algorithm_version' => 'test', 'status' => 'completed',
        'started_at' => $at]);
    $round = DB::table('offer_rounds')->insertGetId(['request_id' => $request->id, 'matching_run_id' => $run, 'search_generation' => 1,
        'round_no' => 1, 'kind' => 'automatic', 'status' => 'closed', 'opened_at' => $at, 'expires_at' => $at->addMinutes(10), 'closed_at' => $at->addMinutes(10)]);
    DB::table('offers')->insert(['round_id' => $round, 'request_id' => $request->id, 'technician_id' => $technicianId, 'status' => $status,
        'available_at' => $at, 'expires_at' => $at->addMinutes(10), 'responded_at' => $status === 'expired' ? null : $at->addMinutes($minutes),
        'reference_fee_snapshot' => '80.00']);
}

it('S07-TC-266 Usuarios filtra por plan, ordena, cuenta por rol y responde sus pestañas sobre SQLite', function () {
    expect(DB::connection()->getDriverName())->toBe('sqlite');
    foreach ([['Zoila', 'premium'], ['Adela', 'free']] as [$name, $plan]) {
        $profile = ClientProfileFactory::new()->create(['plan' => $plan, 'district_id' => Sprint04::district()]);
        $profile->user->forceFill(['name' => $name, 'phone' => '987654321'])->save();
    }
    $technician = Sprint04::technician();
    s07a4SqliteOffer($technician->id, 'accepted', 2);
    $this->actingAs($admin = Sprint02::admin());

    $list = $this->getJson('/api/v1/admin/users?role=client&sort=name&dir=asc')->assertOk()->json('data');
    expect(array_column($list['items'], 'name'))->toBe(['Adela', 'Usuario de prueba', 'Zoila']) // el tercero es el cliente de la oferta
        ->and($list['items'][0]['phone_masked'])->toBe('••• ••• 321')
        ->and($list['role_counts'])->toMatchArray(['client' => 3, 'technician' => 1, 'admin' => 1]);
    expect($this->getJson('/api/v1/admin/users?plan=premium')->json('data.items.*.name'))->toBe(['Zoila']);
    $zoila = $list['items'][2]['id'];
    $this->postJson("/api/v1/admin/users/$zoila/phone-reveal")->assertOk()->assertJsonPath('data.phone', '987654321');
    expect($this->getJson("/api/v1/admin/users/$zoila/audit")->json('data.items.0.action'))->toBe('user.phone_revealed')
        ->and($this->getJson("/api/v1/admin/users/{$technician->user_id}/offers")->json('data.items.0'))->toMatchArray(['status' => 'accepted', 'response_minutes' => 4])
        ->and($this->getJson("/api/v1/admin/users/$zoila/requests")->json('data.total'))->toBe(0)
        ->and($this->getJson("/api/v1/admin/users/{$admin->id}/activity")->json('data.total'))->toBe(1);
});

it('S07-TC-267 la bandeja de Verificación, la vista previa y la nota responden sobre SQLite', function () {
    $old = Sprint02::readyTechnician();
    $new = Sprint02::readyTechnician();
    foreach ([[$old, 30], [$new, 3]] as [$technician, $hours]) {
        DB::table('audit_entries')->insert(['actor_id' => $technician->user_id, 'actor_kind' => 'user', 'action' => 'technician.verification_requested',
            'subject_type' => 'technician_profile', 'subject_id' => $technician->id, 'reason' => 'Pidió la verificación.',
            'correlation_id' => (string) Str::uuid(), 'occurred_at' => now()->subHours($hours)]);
    }
    $this->actingAs(Sprint02::admin());

    $pending = $this->getJson('/api/v1/admin/technicians?tab=pending')->assertOk()->json('data');
    expect(array_column($pending['items'], 'id'))->toBe([$old->id, $new->id])
        ->and($pending['tab_counts'])->toBe(['pending' => 2, 'observed' => 0, 'approved' => 0]);
    $document = DB::table('technician_documents')->where('technician_id', $old->id)->value('id');
    $this->get("/api/v1/admin/technicians/{$old->id}/documents/$document/preview")->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->postJson("/api/v1/admin/technicians/{$old->id}/reviews", ['decision' => 'reject', 'reason' => 'Corto.', 'expected_version' => $old->version])
        ->assertUnprocessable();
    $this->postJson("/api/v1/admin/technicians/{$old->id}/reviews", ['decision' => 'reject', 'reason' => 'El documento no se lee (sintético).',
        'expected_version' => $old->version])->assertCreated();
    expect($this->getJson('/api/v1/admin/technicians?tab=observed')->json('data.tab_counts'))->toBe(['pending' => 1, 'observed' => 1, 'approved' => 0]);
});

it('S07-TC-268 Desempeño de técnicos calcula las métricas de 30 días y la señal sobre SQLite', function () {
    $low = Sprint04::technician(['profile' => ['display_name' => 'Técnico Bajo']]);
    foreach (['accepted', 'rejected', 'rejected', 'rejected', 'expired'] as $index => $status) {
        s07a4SqliteOffer($low->id, $status, $index + 1, 6);
    }
    s07a4SqliteOffer($low->id, 'accepted', 40);
    $this->actingAs(Sprint02::admin());

    $row = $this->getJson('/api/v1/admin/technicians/performance')->assertOk()->json('data.items.0');
    expect($row)->toMatchArray(['name' => 'Técnico Bajo', 'offers' => 5, 'accepted' => 1, 'acceptance_percent' => 20,
        'avg_response_minutes' => 6.0, 'expired' => 1, 'cancellations' => 0, 'completed' => 0, 'alert' => true]);
});
