<?php

namespace App\Modules\FAdministration\Application;

use App\Shared\Rules\RuleBook;
use App\Shared\Rules\RulesUnavailable;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Fase A4 del panel del administrador: Desempeño de técnicos en los últimos 30 días (D-126), solo con datos reales.
 * - **Ofertas:** las decididas (aceptadas, rechazadas o vencidas) que llegaron en la ventana; la aceptación es aceptadas / ofertas.
 * - **Tiempo medio de respuesta:** minutos entre la llegada y la respuesta, en las aceptadas o rechazadas.
 * - **Cancelaciones:** solicitudes asignadas al técnico y canceladas en la ventana. Solo informativa: no entra en la señal.
 * - **Completados:** participaciones terminadas en la ventana.
 * - **Señal «Desempeño bajo»:** los umbrales de D-118 en las reglas vigentes (la misma regla que LowPerformance).
 * Aparecen los técnicos activos o suspendidos y cualquiera con ofertas en la ventana; sin ofertas, las métricas van en null.
 */
final class TechnicianPerformance
{
    public const SORTS = ['name', 'acceptance', 'response', 'expired', 'cancellations', 'completed'];

    public function __construct(private readonly RuleBook $rules) {}

    public function report(array $filters): array
    {
        $now = CarbonImmutable::now();
        $from = $now->subDays(LowPerformance::DAYS);
        $limits = $this->limits();
        $offers = DB::table('offers')->where('available_at', '>=', $from)->whereIn('status', ['accepted', 'rejected', 'expired'])
            ->groupBy('technician_id')->select(['technician_id', DB::raw('COUNT(*) as decided'),
                DB::raw("SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted"),
                DB::raw("SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) as expired")])->get()->keyBy('technician_id');
        $responses = DB::table('offers')->where('available_at', '>=', $from)->whereIn('status', ['accepted', 'rejected'])
            ->whereNotNull('responded_at')->get(['technician_id', 'available_at', 'responded_at'])->groupBy('technician_id')
            ->map(fn ($rows) => round($rows->avg(fn (object $row) => CarbonImmutable::parse($row->available_at)
                ->diffInSeconds(CarbonImmutable::parse($row->responded_at)) / 60), 1));
        $cancelled = DB::table('participations as p')->join('service_requests as s', 's.id', '=', 'p.request_id')
            ->where('s.status', 'cancelled')->where('s.cancelled_at', '>=', $from)->groupBy('p.technician_id')
            ->select(['p.technician_id', DB::raw('COUNT(DISTINCT p.request_id) as total')])->pluck('total', 'p.technician_id');
        $completed = DB::table('participations')->where('status', 'completed')->where('completed_at', '>=', $from)->groupBy('technician_id')
            ->select(['technician_id', DB::raw('COUNT(*) as total')])->pluck('total', 'technician_id');

        $items = DB::table('technician_profiles')
            ->where(fn ($q) => $q->whereIn('status', ['active', 'suspended'])->orWhereIn('id', $offers->keys()->all()))
            ->get(['id', 'user_id', 'display_name', 'status'])
            ->map(fn (object $row) => $this->row($row, $offers[$row->id] ?? null, $responses[$row->id] ?? null,
                (int) ($cancelled[$row->id] ?? 0), (int) ($completed[$row->id] ?? 0), $limits));
        if ($filters['alert'] ?? false) {
            $items = $items->where('alert', true);
        }

        return ['days' => LowPerformance::DAYS, 'thresholds' => $limits === null ? null : ['min_offers' => $limits['low_performance_min_offers'],
            'acceptance_percent' => $limits['low_performance_acceptance_percent'], 'expired_offers' => $limits['low_performance_expired_offers']],
            'items' => $this->sort($items, $filters['sort'] ?? 'name', $filters['dir'] ?? null)->values()->all(),
            'generated_at' => $now->toISOString()];
    }

    private function row(object $profile, ?object $offers, ?float $response, int $cancellations, int $completed, ?array $limits): array
    {
        $decided = (int) ($offers->decided ?? 0);
        $accepted = (int) ($offers->accepted ?? 0);
        $expired = (int) ($offers->expired ?? 0);
        $reasons = [];
        if ($limits !== null && $decided >= $limits['low_performance_min_offers']) {
            if ($accepted * 100 < $limits['low_performance_acceptance_percent'] * $decided) {
                $reasons[] = 'acceptance';
            }
            if ($expired >= $limits['low_performance_expired_offers']) {
                $reasons[] = 'expired';
            }
        }

        return ['technician_id' => (int) $profile->id, 'user_id' => (int) $profile->user_id, 'name' => $profile->display_name,
            'status' => $profile->status, 'offers' => $decided, 'accepted' => $accepted,
            'acceptance_percent' => $decided === 0 ? null : (int) round($accepted * 100 / $decided),
            'avg_response_minutes' => $response, 'expired' => $expired, 'cancellations' => $cancellations, 'completed' => $completed,
            'alert' => $reasons !== [], 'alert_reasons' => $reasons];
    }

    /** Orden estable; los null («—») van al final en cualquier dirección. */
    private function sort($items, string $sort, ?string $direction)
    {
        $key = ['name' => 'name', 'acceptance' => 'acceptance_percent', 'response' => 'avg_response_minutes', 'expired' => 'expired',
            'cancellations' => 'cancellations', 'completed' => 'completed'][$sort];
        $descending = ($direction ?? ($sort === 'name' ? 'asc' : 'desc')) === 'desc';

        return $items->sort(function (array $a, array $b) use ($key, $descending) {
            if ($a[$key] === null || $b[$key] === null) {
                return ($a[$key] === null) <=> ($b[$key] === null) ?: $a['technician_id'] <=> $b['technician_id'];
            }
            $order = is_string($a[$key]) ? strcoll($a[$key], $b[$key]) : $a[$key] <=> $b[$key];

            return ($descending ? -$order : $order) ?: $a['technician_id'] <=> $b['technician_id'];
        });
    }

    /** Umbrales de D-118 de la versión vigente, o null si no los trae (la tabla se muestra sin señal). */
    private function limits(): ?array
    {
        try {
            $version = $this->rules->currentVersionId();

            return collect(['low_performance_min_offers', 'low_performance_acceptance_percent', 'low_performance_expired_offers'])
                ->mapWithKeys(fn (string $code) => [$code => $this->rules->integer($version, $code)])->all();
        } catch (RulesUnavailable) {
            return null;
        }
    }
}
