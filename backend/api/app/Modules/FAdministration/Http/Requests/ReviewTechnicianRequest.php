<?php

namespace App\Modules\FAdministration\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Decisión de verificación (D-13, D-50): aprobar u observar («reject»), siempre con nota. Fase A4: la nota va de 10 a 500
 * caracteres, igual que los motivos de la intervención de la Fase A3 (antes, de 5 a 2000).
 */
final class ReviewTechnicianRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'decision' => ['required', Rule::in(['approve', 'reject'])],
            'reason' => ['required', 'string', 'min:10', 'max:500'],
            'expected_version' => ['required', 'integer', 'min:1'],
        ];
    }
}
