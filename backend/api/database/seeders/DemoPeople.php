<?php

namespace Database\Seeders;

use App\Modules\BMatching\Application\Matcher;
use App\Shared\Rules\RuleBook;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Panel del administrador, Fase A4 (solo DemoSeeder, APP_ENV=local): datos para que Verificación y Desempeño tengan
 * contenido, todos sintéticos y rotulados «(demostración)».
 * - **Bandeja:** 2 técnicos por revisar (pedido hace 3 días y hace 5 horas) y 2 observados con su nota, cada uno con
 *   un documento de identidad PNG y un certificado PDF que dicen «DOCUMENTO DE DEMOSTRACIÓN» (sin datos reales).
 * - **Desempeño de 30 días:** con la cuenta demo-desempeno, ofertas de dos técnicos con desempeño alto y de uno con
 *   desempeño bajo (demo-tecnico-ocupado ya queda bajo con DemoAdminOperations).
 * - Todos los documentos de verificación de la demo (también los de siembras anteriores) se reescriben con el rótulo.
 * Cada siembra borra lo suyo y lo vuelve a crear con el reloj de ese momento.
 */
final class DemoPeople
{
    public const SOURCE = 'demo-seeder-a4';

    /** Cuentas de la bandeja: alias => datos del técnico, estado de verificación, horas desde el pedido o la observación y nota. */
    public const QUEUE = [
        'demo-tecnico-revision-antigua' => ['given' => 'Técnico Demo', 'family' => 'Revisión Antigua', 'name' => 'Técnico Demo Revisión Antigua',
            'phone' => '900000160', 'base' => 'HUANCAYO', 'districts' => ['HUANCAYO', 'EL-TAMBO'], 'services' => ['computo-redes' => '70.00'],
            'years' => 5, 'verification' => 'pending', 'hours' => 72],
        'demo-tecnico-revision-reciente' => ['given' => 'Técnica Demo', 'family' => 'Revisión Reciente', 'name' => 'Técnica Demo Revisión Reciente',
            'phone' => '900000161', 'base' => 'CHILCA', 'districts' => ['CHILCA'], 'services' => ['frio-mantenimiento' => '85.00'],
            'years' => 3, 'verification' => 'pending', 'hours' => 5],
        'demo-tecnico-observado-certificado' => ['given' => 'Técnico Demo', 'family' => 'Observado Certificado', 'name' => 'Técnico Demo Observado Certificado',
            'phone' => '900000162', 'base' => 'EL-TAMBO', 'districts' => ['EL-TAMBO'], 'services' => ['electricidad-tableros' => '140.00'],
            'years' => 7, 'verification' => 'rejected', 'hours' => 26,
            'note' => 'El certificado está vencido; sube uno vigente (demostración).'],
        'demo-tecnico-observado-foto' => ['given' => 'Técnica Demo', 'family' => 'Observada Foto', 'name' => 'Técnica Demo Observada Foto',
            'phone' => '900000163', 'base' => 'HUANCAYO', 'districts' => ['HUANCAYO'], 'services' => ['computo-software' => '45.00'],
            'years' => 2, 'verification' => 'rejected', 'hours' => 96,
            'note' => 'La foto del documento de identidad no se lee; vuelve a tomarla con buena luz (demostración).'],
    ];

    /** Técnico de la demo con desempeño bajo (además de demo-tecnico-ocupado). */
    public const LOW = ['given' => 'Técnico Demo', 'family' => 'Bajo Desempeño', 'name' => 'Técnico Demo Bajo Desempeño', 'phone' => '900000164',
        'base' => 'EL-TAMBO', 'districts' => ['EL-TAMBO', 'HUANCAYO'], 'services' => ['computo-hardware' => '55.00'], 'years' => 1];

    /** [días atrás, estado de la oferta, desenlace del trabajo o null] por técnico. */
    private const HIGH = [[2, 'accepted', 'completed'], [4, 'accepted', 'completed'], [6, 'accepted', 'completed'], [9, 'accepted', 'cancelled'],
        [12, 'accepted', 'completed'], [15, 'rejected', null]];

    private const LOW_HISTORY = [[1, 'accepted', 'completed'], [3, 'rejected', null], [5, 'rejected', null], [8, 'rejected', null],
        [11, 'expired', null], [14, 'expired', null]];

    /**
     * @param  array<string, int>  $queue  alias => id del perfil de técnico de la bandeja
     * @param  list<int>  $high  técnicos con desempeño alto
     */
    public function run(int $adminId, array $queue, int $clientProfileId, array $high, int $low): void
    {
        $now = CarbonImmutable::now();
        DB::table('audit_entries')->where('source_code', self::SOURCE)->delete();
        foreach ($queue as $alias => $technicianId) {
            $data = self::QUEUE[$alias];
            $since = $now->subHours($data['hours']);
            $this->documents($technicianId, $data['verification'] === 'pending' ? 'pending' : 'rejected');
            $this->reviews($technicianId);
            if ($data['verification'] === 'pending') {
                DB::table('audit_entries')->insert(['actor_id' => DB::table('technician_profiles')->where('id', $technicianId)->value('user_id'),
                    'actor_kind' => 'user', 'action' => 'technician.verification_requested', 'subject_type' => 'technician_profile',
                    'subject_id' => $technicianId, 'reason' => 'Pidió la verificación (demostración).', 'correlation_id' => (string) Str::uuid(),
                    'occurred_at' => $since, 'source_code' => self::SOURCE]);

                continue;
            }
            DB::table('technician_reviews')->insert(['technician_id' => $technicianId, 'reviewer_id' => $adminId, 'decision' => 'reject',
                'reason' => $data['note'], 'checklist' => '{}', 'reviewed_at' => $since]);
        }
        $this->performance($clientProfileId, $high, $low, $now);
        $this->relabel();
    }

    /** Documento de identidad PNG y certificado PDF de demostración, en el estado pedido. */
    private function documents(int $technicianId, string $status): void
    {
        $ownerId = (int) DB::table('technician_profiles')->where('id', $technicianId)->value('user_id');
        $png = (string) file_get_contents(database_path('seeders/demo-documents/documento-demostracion.png'));
        foreach ([['Documento de identidad', 'png', 'image/png', $png], ['Certificado o constancia técnica', 'pdf', 'application/pdf', null]]
            as [$label, $extension, $mime, $content]) {
            $content ??= self::pdf($label);
            $key = "media/demo/verificacion-$technicianId-".Str::slug($label).".$extension";
            Storage::disk('local')->put($key, $content);
            DB::table('media_files')->updateOrInsert(['disk' => 'local', 'storage_key' => $key], [
                'owner_id' => $ownerId, 'original_name' => 'documento-de-demostracion.'.$extension, 'mime_type' => $mime,
                'byte_size' => strlen($content), 'sha256' => hash('sha256', $content), 'visibility' => 'private', 'scan_status' => 'clean',
                'purpose' => 'document', 'retired_at' => null,
            ]);
            $media = (int) DB::table('media_files')->where('disk', 'local')->where('storage_key', $key)->value('id');
            DB::table('technician_documents')->updateOrInsert(['media_id' => $media], ['technician_id' => $technicianId, 'document_type' => $label,
                'review_status' => $status, 'reviewed_at' => $status === 'pending' ? null : now()->subDay()]);
        }
    }

    /** Las revisiones de una siembra anterior (o hechas a mano en la demo) se borran para volver al estado de la bandeja. */
    private function reviews(int $technicianId): void
    {
        $reviews = DB::table('technician_reviews')->where('technician_id', $technicianId)->pluck('id');
        DB::table('review_documents')->whereIn('review_id', $reviews)->delete();
        DB::table('technician_reviews')->whereIn('id', $reviews)->delete();
    }

    private function performance(int $clientProfileId, array $high, int $low, CarbonImmutable $now): void
    {
        $this->reset($clientProfileId);
        $rule = app(RuleBook::class)->currentVersionId();
        $district = (int) DB::table('districts')->where('code', 'HUANCAYO')->value('id');
        $number = 0;
        foreach ([...array_map(fn (int $id) => [$id, self::HIGH], $high), [$low, self::LOW_HISTORY]] as [$technicianId, $history]) {
            $service = DB::table('technician_services')->where('technician_id', $technicianId)->orderBy('id')->first(['subcategory_id', 'reference_fee']);
            foreach ($history as [$days, $offer, $outcome]) {
                $number++;
                $at = $now->subDays($days)->setTime(14, 0);
                $status = match (true) {
                    $outcome === 'completed' => 'completed',
                    $outcome === 'cancelled' => 'cancelled',
                    default => 'expired',
                };
                $request = DB::table('service_requests')->insertGetId([
                    'client_id' => $clientProfileId, 'subcategory_id' => $service->subcategory_id, 'district_id' => $district,
                    'description' => "Desempeño de demostración #$number: pedido sintético para las métricas de 30 días.",
                    'address' => 'Dirección de demostración '.(900 + $number), 'mode' => 'asap', 'source' => 'automatic', 'status' => $status,
                    'reference_fee_snapshot' => $service->reference_fee, 'rule_version_id' => $rule, 'submitted_at' => $at,
                    'search_generation' => 1, 'version' => 2, 'created_at' => $at, 'updated_at' => $at,
                    'closed_at' => $status === 'cancelled' ? null : $at->addHours(5),
                    'cancelled_at' => $status === 'cancelled' ? $at->addHours(2) : null,
                    'cancellation_reason_code' => $status === 'cancelled' ? 'reschedule' : null,
                ]);
                $offerId = $this->offer($request, $technicianId, $offer, $at, $rule, (string) $service->reference_fee, 2 + $number % 5);
                if ($outcome !== null) {
                    DB::table('participations')->insert(['request_id' => $request, 'technician_id' => $technicianId, 'offer_id' => $offerId,
                        'slot' => 'primary', 'status' => $outcome, 'reference_fee_snapshot' => $service->reference_fee, 'currency' => 'PEN',
                        'assigned_at' => $at->addMinutes(20), 'started_at' => $outcome === 'completed' ? $at->addHours(2) : null,
                        'completed_at' => $outcome === 'completed' ? $at->addHours(4) : null]);
                }
            }
        }
    }

    private function offer(int $requestId, int $technicianId, string $status, CarbonImmutable $at, int $rule, string $fee, int $minutes): int
    {
        $run = DB::table('matching_runs')->insertGetId(['request_id' => $requestId, 'search_generation' => 1, 'attempt_no' => 1,
            'run_trigger' => 'submission', 'rule_version_id' => $rule, 'algorithm_version' => Matcher::ALGORITHM, 'status' => 'completed',
            'eligible_count' => 1, 'started_at' => $at, 'finished_at' => $at]);
        $round = DB::table('offer_rounds')->insertGetId(['request_id' => $requestId, 'matching_run_id' => $run, 'search_generation' => 1,
            'round_no' => 1, 'kind' => 'automatic', 'status' => 'closed', 'opened_at' => $at, 'expires_at' => $at->addMinutes(10),
            'closed_at' => $at->addMinutes(10)]);

        return DB::table('offers')->insertGetId(['round_id' => $round, 'request_id' => $requestId, 'technician_id' => $technicianId,
            'status' => $status, 'available_at' => $at, 'expires_at' => $at->addMinutes(10),
            'responded_at' => $status === 'expired' ? null : $at->addMinutes($minutes), 'reference_fee_snapshot' => $fee, 'currency' => 'PEN',
            'version' => 2, 'created_at' => $at, 'updated_at' => $at]);
    }

    /** Borra las solicitudes de demo-desempeno de una siembra anterior con todo lo que cuelga de ellas. */
    private function reset(int $clientProfileId): void
    {
        $requests = DB::table('service_requests')->where('client_id', $clientProfileId)->pluck('id');
        DB::table('participations')->whereIn('request_id', $requests)->delete();
        DB::table('offers')->whereIn('request_id', $requests)->delete();
        DB::table('offer_rounds')->whereIn('request_id', $requests)->delete();
        DB::table('matching_runs')->whereIn('request_id', $requests)->delete();
        DB::table('request_events')->whereIn('request_id', $requests)->delete();
        DB::table('service_requests')->whereIn('id', $requests)->delete();
    }

    /** Todos los documentos PDF de verificación de la demo (también los de siembras anteriores) llevan el rótulo visible. */
    private function relabel(): void
    {
        $files = DB::table('technician_documents as t')->join('media_files as m', 'm.id', '=', 't.media_id')
            ->where('m.disk', 'local')->where('m.storage_key', 'like', 'media/demo/verificacion-%')->where('m.mime_type', 'application/pdf')
            ->get(['m.id', 'm.storage_key', 't.document_type']);
        foreach ($files as $file) {
            $content = self::pdf($file->document_type);
            Storage::disk('local')->put($file->storage_key, $content);
            DB::table('media_files')->where('id', $file->id)->update(['byte_size' => strlen($content), 'sha256' => hash('sha256', $content),
                'original_name' => 'documento-de-demostracion.pdf']);
        }
    }

    /**
     * PDF de una página con «DOCUMENTO DE DEMOSTRACIÓN», el tipo de documento y «Sin datos reales», en Helvetica con
     * WinAnsi (los acentos van en octal). Sin datos personales.
     */
    public static function pdf(string $label): string
    {
        $text = fn (string $value) => str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], (string) mb_convert_encoding($value, 'Windows-1252', 'UTF-8'));
        $stream = "0.75 0.22 0.17 RG 6 w 24 24 564 744 re S\nBT /F1 30 Tf 0.75 0.22 0.17 rg 60 680 Td (".$text('DOCUMENTO DE DEMOSTRACIÓN').") Tj ET\n"
            .'BT /F1 16 Tf 0.12 0.16 0.22 rg 60 640 Td ('.$text($label).") Tj ET\n"
            .'BT /F1 14 Tf 60 610 Td ('.$text('Sin datos reales · No válido como documento · TécnicoYa Huancayo').") Tj ET\n";
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
            '<< /Length '.strlen($stream)." >>\nstream\n".$stream."endstream",
        ];
        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $index => $object) {
            $offsets[] = strlen($pdf);
            $pdf .= ($index + 1)." 0 obj\n$object\nendobj\n";
        }
        $xref = strlen($pdf);
        $pdf .= 'xref'."\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n";
        foreach ($offsets as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }

        return $pdf.'trailer'."\n<< /Size ".(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n$xref\n%%EOF\n";
    }
}
