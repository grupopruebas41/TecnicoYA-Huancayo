<?php

namespace App\Modules\FAdministration\Application;

use App\Models\User;
use App\Shared\Audit\AuditTrail;
use App\Shared\Http\ApiResponse;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Fase A4 del panel del administrador: pestañas del detalle del usuario (Actividad, Solicitudes u Ofertas y Auditoría),
 * todas paginadas, y «Mostrar» el teléfono (D-127). Ninguna devuelve dirección, preferencias de accesibilidad ni datos
 * de salud o discapacidad (Ley 29733): cada consulta elige sus columnas una por una.
 */
final class UserHistory
{
    public function __construct(private readonly AuditTrail $audit) {}

    /** Lo que hizo la propia cuenta (accesos de administrador, contraseñas, sesiones y sus acciones), del más reciente al más antiguo. */
    public function activity(int $userId, array $page): array
    {
        $this->user($userId);
        $query = DB::table('audit_entries')->where('actor_id', $userId);

        return $this->page($query->orderByDesc('occurred_at')->orderByDesc('id'), $page,
            fn (object $row) => ['action' => $row->action, 'occurred_at' => $this->iso($row->occurred_at)], ['action', 'occurred_at']);
    }

    public function requests(int $userId, array $page): array
    {
        $this->user($userId);
        $client = DB::table('client_profiles')->where('user_id', $userId)->value('id');
        if ($client === null) {
            throw $this->invalid('USER_NOT_CLIENT', 'api.user_not_client');
        }
        $query = DB::table('service_requests as s')->join('subcategories as sc', 'sc.id', '=', 's.subcategory_id')
            ->join('districts as d', 'd.id', '=', 's.district_id')->where('s.client_id', $client)
            ->orderByDesc('s.created_at')->orderByDesc('s.id');

        return $this->page($query, $page, fn (object $row) => ['id' => (int) $row->id, 'status' => $row->status, 'subcategory' => $row->subcategory,
            'district' => $row->district, 'created_at' => $this->iso($row->created_at)],
            ['s.id', 's.status', 's.created_at', 'sc.name as subcategory', 'd.name as district']);
    }

    public function offers(int $userId, array $page): array
    {
        $this->user($userId);
        $technician = DB::table('technician_profiles')->where('user_id', $userId)->value('id');
        if ($technician === null) {
            throw $this->invalid('USER_NOT_TECHNICIAN', 'api.user_not_technician');
        }
        $query = DB::table('offers as o')->join('service_requests as s', 's.id', '=', 'o.request_id')
            ->join('subcategories as sc', 'sc.id', '=', 's.subcategory_id')->join('districts as d', 'd.id', '=', 's.district_id')
            ->where('o.technician_id', $technician)->orderByDesc('o.available_at')->orderByDesc('o.id');

        return $this->page($query, $page, fn (object $row) => ['id' => (int) $row->id, 'request_id' => (int) $row->request_id,
            'status' => $row->status, 'subcategory' => $row->subcategory, 'district' => $row->district,
            'available_at' => $this->iso($row->available_at), 'responded_at' => $row->responded_at === null ? null : $this->iso($row->responded_at),
            'response_minutes' => $row->responded_at === null ? null
                : (int) round(Carbon::parse($row->available_at)->diffInSeconds(Carbon::parse($row->responded_at)) / 60)],
            ['o.id', 'o.request_id', 'o.status', 'o.available_at', 'o.responded_at', 'sc.name as subcategory', 'd.name as district']);
    }

    /** Lo que se hizo sobre la cuenta y, si es técnico, sobre su perfil (revisiones, suspensiones). */
    public function audit(int $userId, array $page): array
    {
        $this->user($userId);
        $technician = DB::table('technician_profiles')->where('user_id', $userId)->value('id');
        $query = DB::table('audit_entries as a')->leftJoin('users as actor', 'actor.id', '=', 'a.actor_id')
            ->where(fn (Builder $q) => $q->where(fn (Builder $q) => $q->where('a.subject_type', 'user')->where('a.subject_id', $userId))
                ->when($technician !== null, fn (Builder $q) => $q->orWhere(fn (Builder $q) => $q->where('a.subject_type', 'technician_profile')
                    ->where('a.subject_id', $technician))))
            ->orderByDesc('a.occurred_at')->orderByDesc('a.id');

        return $this->page($query, $page, fn (object $row) => ['action' => $row->action, 'reason' => $row->reason, 'actor' => $row->actor,
            'occurred_at' => $this->iso($row->occurred_at)], ['a.action', 'a.reason', 'a.occurred_at', 'actor.name as actor']);
    }

    /** D-127: el teléfono completo solo sale de aquí, auditado y sin caché (lo pone el controlador). */
    public function revealPhone(User $actor, int $userId): array
    {
        $user = $this->user($userId);
        if ($user->phone !== null) {
            $this->audit->record($actor, 'user.phone_revealed', 'users.manage', 'user', $userId, 'Teléfono mostrado en el detalle del usuario.');
        }

        return ['phone' => $user->phone];
    }

    private function user(int $userId): object
    {
        $user = DB::table('users')->where('id', $userId)->first(['id', 'phone']);
        abort_unless($user, 404);

        return $user;
    }

    private function page(Builder $query, array $page, callable $present, array $columns): array
    {
        $number = max(1, (int) ($page['page'] ?? 1));
        $perPage = (int) ($page['per_page'] ?? 10);
        $total = (clone $query)->reorder()->count();
        $rows = $query->offset(($number - 1) * $perPage)->limit($perPage)->get($columns);

        return ['items' => $rows->map($present)->all(), 'page' => $number, 'per_page' => $perPage, 'total' => $total];
    }

    private function iso(mixed $value): string
    {
        return Carbon::parse($value)->toISOString();
    }

    private function invalid(string $code, string $message): HttpResponseException
    {
        return new HttpResponseException(ApiResponse::error($code, __($message), 422));
    }
}
