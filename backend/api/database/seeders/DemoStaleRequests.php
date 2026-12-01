<?php

namespace Database\Seeders;

use App\Modules\BMatching\Application\MatchingRules;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * DEF-90 (segunda revisión del #70): en una base local sin el worker de la cola ni el programador de tareas, una
 * solicitud enviada nunca pasa por el emparejamiento ni por el barrido y queda «buscando» semanas (por ejemplo, la N.º 1
 * con «Preparando la primera ronda»). DemoSeeder pone al día las solicitudes de las cuentas sintéticas con las mismas
 * reglas del flujo real (MatchingFlow y Sweep), con las fechas en que habría ocurrido cada paso:
 * - lo que busca sin una ronda abierta vigente pasa al pendiente de 24 h (pending_hours) desde que se envió o desde que
 *   cerró su última ronda; si ese plazo ya pasó, vence en ese momento;
 * - un pendiente con el plazo vencido vence en su plazo (D-21).
 * Cada paso deja su evento en la línea de tiempo. Lo que busca con una ronda abierta vigente no cambia. Solo DemoSeeder.
 */
final class DemoStaleRequests
{
    public function __construct(private readonly MatchingRules $rules) {}

    /** @param list<int> $clientIds Devuelve cuántas solicitudes cambió. */
    public function settle(array $clientIds): int
    {
        $now = CarbonImmutable::now();
        $changed = 0;
        $requests = DB::table('service_requests')->whereIn('client_id', $clientIds)->whereIn('status', ['sent', 'pending_availability'])
            ->orderBy('id')->get();
        foreach ($requests as $request) {
            $changed += DB::transaction(fn () => $this->settleOne($request, $now));
        }

        return $changed;
    }

    private function settleOne(object $request, CarbonImmutable $now): int
    {
        $utc = fn (?string $value) => $value === null ? null : CarbonImmutable::parse($value, 'UTC');
        if ($request->status === 'pending_availability') {
            $deadline = $utc($request->pending_expires_at);
            if ($deadline === null || $deadline->greaterThan($now)) {
                return 0;
            }
            $this->expire($request, $deadline, 1);

            return 1;
        }

        $rounds = DB::table('offer_rounds')->where('request_id', $request->id)->where('search_generation', $request->search_generation)->get();
        if ($rounds->contains(fn (object $round) => $round->status === 'open' && $utc($round->expires_at)->greaterThan($now))) {
            return 0;
        }
        $hours = $this->rules->parameters((int) $request->rule_version_id)['pending_hours'] ?? null;
        if ($hours === null) {
            return 0;
        }
        // La búsqueda terminó al enviarse (sin rondas) o al cerrar la última ronda (una abierta vencida cierra en su plazo).
        $since = $utc($request->submitted_at) ?? $utc($request->created_at);
        foreach ($rounds as $round) {
            $end = $utc($round->closed_at) ?? $utc($round->expires_at);
            if ($end !== null && $end->greaterThan($since)) {
                $since = $end;
            }
            if ($round->status !== 'closed') {
                DB::table('offer_rounds')->where('id', $round->id)->update(['status' => 'closed', 'closed_at' => $round->expires_at]);
            }
        }
        foreach (DB::table('offers')->where('request_id', $request->id)->where('status', 'pending')->get() as $offer) {
            DB::table('offers')->where('id', $offer->id)->update(['status' => 'expired', 'version' => (int) $offer->version + 1, 'updated_at' => $offer->expires_at]);
            $this->event($request, $utc($offer->expires_at), 'offer.expired', 'pending', 'expired', 'La oferta venció sin respuesta.', (int) $request->version);
        }
        // D-21: si ya estuvo en el pendiente, conserva su primer plazo.
        $deadline = $utc($request->pending_expires_at) ?? $since->addHours((int) $hours);
        $version = (int) $request->version + 1;
        DB::table('service_requests')->where('id', $request->id)->update([
            'status' => 'pending_availability', 'pending_since' => $request->pending_since ?? $since,
            'pending_expires_at' => $deadline, 'version' => $version, 'updated_at' => $now,
        ]);
        $this->event($request, $since, 'request.pending', 'sent', 'pending_availability',
            'Sin técnicos elegibles: la solicitud queda pendiente de disponibilidad.', $version);
        if (! $deadline->greaterThan($now)) {
            $this->expire(DB::table('service_requests')->find($request->id), $deadline, 1);
        }

        return 1;
    }

    private function expire(object $request, CarbonImmutable $at, int $step): void
    {
        $version = (int) $request->version + $step;
        DB::table('service_requests')->where('id', $request->id)->update(['status' => 'expired', 'closed_at' => $at, 'version' => $version,
            'updated_at' => now()]);
        $this->event($request, $at, 'request.expired', 'pending_availability', 'expired', 'La solicitud expiró sin técnicos disponibles en 24 horas.', $version);
    }

    private function event(object $request, CarbonImmutable $at, string $type, ?string $from, ?string $to, string $summary, int $version): void
    {
        DB::table('request_events')->insert([
            'request_id' => $request->id, 'actor_id' => null, 'event_type' => $type, 'from_status' => $from, 'to_status' => $to,
            'summary' => $summary, 'metadata' => json_encode(['demo_settled' => true]), 'occurred_at' => $at,
            'correlation_id' => (string) Str::uuid(), 'request_version' => $version,
        ]);
    }
}
