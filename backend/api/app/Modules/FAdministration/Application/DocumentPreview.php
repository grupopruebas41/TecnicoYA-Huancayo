<?php

namespace App\Modules\FAdministration\Application;

use App\Models\User;
use App\Shared\Audit\AuditTrail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Fase A4 del panel del administrador: vista previa segura de un documento de verificación, solo para quien tiene
 * technicians.verify (lo exige la ruta). Se sirve por streaming autorizado, en línea y sin descarga automática, con
 * Content-Security-Policy sandbox, nosniff y sin caché. Cada vista queda en la auditoría (technician.document_viewed).
 * El documento debe ser de ese técnico, existir en el disco y no estar retirado; si no, 404 (sin pistas).
 */
final class DocumentPreview
{
    /** Tipos que se muestran en línea: imágenes en <img> y PDF en un marco. */
    public const INLINE = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

    public function __construct(private readonly AuditTrail $audit) {}

    public function stream(User $reviewer, int $technicianId, int $documentId): StreamedResponse
    {
        $file = DB::table('technician_documents as t')->join('media_files as m', 'm.id', '=', 't.media_id')
            ->where('t.id', $documentId)->where('t.technician_id', $technicianId)->whereNull('m.retired_at')
            ->first(['t.id', 'm.disk', 'm.storage_key', 'm.mime_type']);
        abort_unless($file && in_array($file->mime_type, self::INLINE, true) && Storage::disk($file->disk)->exists($file->storage_key), 404);
        $this->audit->record($reviewer, 'technician.document_viewed', 'technicians.verify', 'technician_document', (int) $file->id,
            'Vista previa del documento para la verificación.');
        $extension = $file->mime_type === 'application/pdf' ? 'pdf' : explode('/', $file->mime_type)[1];

        return Storage::disk($file->disk)->response($file->storage_key, "documento-{$file->id}.$extension", [
            'Content-Type' => $file->mime_type,
            'Content-Security-Policy' => "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, private',
            'Pragma' => 'no-cache',
            'Cross-Origin-Resource-Policy' => 'same-site',
        ], 'inline');
    }
}
