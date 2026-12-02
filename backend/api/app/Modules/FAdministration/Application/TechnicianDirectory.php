<?php

namespace App\Modules\FAdministration\Application;

use App\Modules\FAdministration\Domain\VerificationChecklist;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Lecturas para verificar técnicos (contrato S2 §9.1 y §9.2). Por lista blanca de campos: nunca correo,
 * teléfono, contraseña ni el contenido o la ruta de los archivos.
 */
final class TechnicianDirectory
{
    /** Estado de la bandeja => condición sobre technician_profiles. */
    public const FILTERS = [
        'pending' => ['status' => 'pending_verification', 'verification_status' => 'pending'],
        'rejected' => ['status' => 'pending_verification', 'verification_status' => 'rejected'],
        'active' => ['status' => 'active'],
        'suspended' => ['status' => 'suspended'],
    ];

    public function __construct(private readonly VerificationChecklist $checklist) {}

    public function inbox(?string $filter): array
    {
        return DB::table('technician_profiles as t')
            ->when($filter !== null, fn ($q) => $q->where(collect(self::FILTERS[$filter])->mapWithKeys(fn ($v, $k) => ["t.$k" => $v])->all()))
            ->orderBy('t.created_at')->orderBy('t.id')
            ->get(['t.id', 't.display_name', 't.status', 't.verification_status', 't.experience_years', 't.created_at', 't.version'])
            ->map(fn (object $row) => [
                'id' => $row->id, 'display_name' => $row->display_name, 'status' => $row->status,
                'verification_status' => $row->verification_status, 'experience_years' => $row->experience_years,
                'documents_count' => DB::table('technician_documents')->where('technician_id', $row->id)->count(),
                'created_at' => Carbon::parse($row->created_at)->toISOString(), 'version' => (int) $row->version,
            ])->all();
    }

    /** Fase A4: pestañas de la bandeja => verification_status (Aprobados incluye a los suspendidos). */
    public const TABS = ['pending' => 'pending', 'observed' => 'rejected', 'approved' => 'approved'];

    /**
     * Fase A4: bandeja por pestaña con el contador de cada una. «Por revisar» y «Observados» van de la espera más larga a
     * la más corta: desde el último pedido de verificación (o el alta del perfil) y desde la última observación.
     * «Aprobados», del más reciente al más antiguo.
     */
    public function queue(string $tab): array
    {
        $counts = DB::table('technician_profiles')->groupBy('verification_status')
            ->select(['verification_status', DB::raw('COUNT(*) as total')])->pluck('total', 'verification_status');
        $rows = DB::table('technician_profiles as t')->leftJoin('districts as d', 'd.id', '=', 't.base_district_id')
            ->where('t.verification_status', self::TABS[$tab])
            ->get(['t.id', 't.user_id', 't.display_name', 't.status', 't.verification_status', 't.experience_years', 't.created_at',
                't.verified_at', 't.version', 'd.name as district']);
        $ids = $rows->pluck('id');
        $requested = DB::table('audit_entries')->where('action', 'technician.verification_requested')->where('subject_type', 'technician_profile')
            ->whereIn('subject_id', $ids)->groupBy('subject_id')->select(['subject_id', DB::raw('MAX(occurred_at) as at')])->pluck('at', 'subject_id');
        $documents = DB::table('technician_documents')->whereIn('technician_id', $ids)->groupBy('technician_id')
            ->select(['technician_id', DB::raw('COUNT(*) as total')])->pluck('total', 'technician_id');
        $reviews = DB::table('technician_reviews')->whereIn('technician_id', $ids)->orderByDesc('reviewed_at')->orderByDesc('id')
            ->get(['technician_id', 'reason', 'reviewed_at'])->unique('technician_id')->keyBy('technician_id');
        $items = $rows->map(function (object $row) use ($tab, $requested, $documents, $reviews) {
            $review = $reviews[$row->id] ?? null;
            $since = match ($tab) {
                'pending' => $requested[$row->id] ?? $row->created_at,
                'observed' => $review?->reviewed_at ?? $row->created_at,
                default => $row->verified_at ?? $row->created_at,
            };

            return ['id' => (int) $row->id, 'user_id' => (int) $row->user_id, 'display_name' => $row->display_name, 'status' => $row->status,
                'verification_status' => $row->verification_status, 'experience_years' => $row->experience_years === null ? null : (int) $row->experience_years,
                'district' => $row->district, 'documents_count' => (int) ($documents[$row->id] ?? 0),
                'waiting_since' => Carbon::parse($since)->toISOString(), 'last_review_reason' => $review?->reason, 'version' => (int) $row->version];
        });
        $sorted = $tab === 'approved' ? $items->sortByDesc('waiting_since') : $items->sortBy('waiting_since');

        return ['items' => $sorted->values()->all(),
            'tab_counts' => collect(self::TABS)->map(fn (string $status) => (int) ($counts[$status] ?? 0))->all()];
    }

    public function card(int $technicianId): array
    {
        $profile = DB::table('technician_profiles')->find($technicianId);
        abort_unless($profile, 404);

        return [
            'id' => $profile->id, 'display_name' => $profile->display_name, 'bio' => $profile->bio,
            'experience_years' => $profile->experience_years, 'status' => $profile->status,
            'verification_status' => $profile->verification_status, 'version' => (int) $profile->version,
            'checklist' => $this->checklist->for($profile),
            'services' => DB::table('technician_services as t')->join('subcategories as s', 's.id', '=', 't.subcategory_id')
                ->where('t.technician_id', $profile->id)->where('t.active', 1)->orderBy('s.display_order')
                ->get(['t.subcategory_id', 's.name as subcategory_name', 't.reference_fee'])->map(fn ($row) => (array) $row)->all(),
            'districts' => DB::table('technician_districts as t')->join('districts as d', 'd.id', '=', 't.district_id')
                ->where('t.technician_id', $profile->id)->where('t.active', 1)->orderBy('d.id')
                ->get(['d.id', 'd.name'])->map(fn ($row) => (array) $row)->all(),
            'documents' => $this->reviewerDocuments($profile->id),
            'reviews' => DB::table('technician_reviews')->where('technician_id', $profile->id)->orderByDesc('reviewed_at')->orderByDesc('id')
                ->get(['decision', 'reason', 'reviewed_at'])
                ->map(fn ($row) => ['decision' => $row->decision, 'reason' => $row->reason, 'reviewed_at' => Carbon::parse($row->reviewed_at)->toISOString()])
                ->all(),
        ];
    }

    /** Documentos del técnico con la URL de descarga controlada por MediaController. */
    public function documents(int $technicianId): array
    {
        return DB::table('technician_documents')->where('technician_id', $technicianId)->orderBy('id')
            ->get(['id', 'document_type', 'review_status', 'media_id'])
            ->map(fn ($row) => (array) $row + ['url' => url("/api/v1/media/{$row->media_id}")])->all();
    }

    /** Fase A4: para la ficha del revisor, con el tipo de archivo y la vista previa segura (solo technicians.verify, auditada). */
    private function reviewerDocuments(int $technicianId): array
    {
        return DB::table('technician_documents as t')->join('media_files as m', 'm.id', '=', 't.media_id')
            ->where('t.technician_id', $technicianId)->orderBy('t.id')
            ->get(['t.id', 't.document_type', 't.review_status', 't.media_id', 'm.mime_type', 'm.byte_size'])
            ->map(fn ($row) => ['id' => $row->id, 'document_type' => $row->document_type, 'review_status' => $row->review_status,
                'media_id' => $row->media_id, 'url' => url("/api/v1/media/{$row->media_id}"), 'mime_type' => $row->mime_type,
                'byte_size' => (int) $row->byte_size,
                'preview_url' => url("/api/v1/admin/technicians/$technicianId/documents/{$row->id}/preview")])->all();
    }
}
