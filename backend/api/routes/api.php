<?php

use App\Http\ApiPaths;
use App\Modules\ARequests\Http\Controllers\ServiceOrderController;
use App\Modules\ARequests\Http\Controllers\ServiceRequestController;
use App\Modules\BMatching\Http\Controllers\OfferController;
use App\Modules\BMatching\Http\Controllers\SelectionController;
use App\Modules\BMatching\Http\Controllers\TechnicianSearchController;
use App\Modules\CNotifications\Http\Controllers\NotificationController;
use App\Modules\FAdministration\Http\Controllers\AdminAnnouncementController;
use App\Modules\FAdministration\Http\Controllers\AdminCatalogController;
use App\Modules\FAdministration\Http\Controllers\AdminTechnicianController;
use App\Modules\FAdministration\Http\Controllers\AdminUserController;
use App\Modules\FAdministration\Http\Controllers\AdminDashboardController;
use App\Modules\FAdministration\Http\Controllers\AdminInsightsController;
use App\Modules\FAdministration\Http\Controllers\AdminOperationsController;
use App\Modules\FAdministration\Http\Controllers\AnnouncementController;
use App\Modules\FAdministration\Http\Controllers\CatalogController;
use App\Modules\FAdministration\Http\Controllers\MediaController;
use App\Modules\FAdministration\Http\Controllers\PasswordResetController;
use App\Modules\FAdministration\Http\Controllers\ProfileController;
use App\Modules\FAdministration\Http\Controllers\TechnicianProfileController;
use Illuminate\Support\Facades\Route;

// El arrancador E2E la usa para saber si la API está lista. La API con token del prototipo se retiró (D-26, D-62).
Route::get('/health', fn () => ['status' => 'ok', 'service' => 'tecnicoya-laravel']);

Route::prefix('v1')->group(function () {
    Route::get('catalog/specialties', [CatalogController::class, 'specialties']);
    Route::get('catalog/subcategories', [CatalogController::class, 'subcategories']);
    // D-92: problemas frecuentes de una subcategoría para el paso 3 del asistente.
    Route::get('catalog/subcategories/{subcategory}/symptoms', [CatalogController::class, 'symptoms'])->whereNumber('subcategory');
    Route::get('catalog/carousel', [CatalogController::class, 'carousel']);
    Route::get('catalog/districts', [CatalogController::class, 'districts']);
    // D-94: buscador «¿Qué se malogró?» (diccionario más IA opcional), público como el catálogo y con límite por IP.
    Route::get('catalog/suggestions', [App\Modules\BMatching\Http\Controllers\CatalogSuggestionController::class, 'index'])
        ->middleware('throttle:catalog-suggestions');
    Route::middleware('throttle:spa-auth')->group(function () {
        Route::post('auth/register', [App\Modules\FAdministration\Http\Controllers\AuthController::class, 'register'])
            ->middleware('session.none'); // D-43
        Route::post('auth/login', [App\Modules\FAdministration\Http\Controllers\AuthController::class, 'login']);
    });
    // D-80: recuperación de contraseña; respuesta neutra y límite por IP y por correo.
    Route::post('auth/password/forgot', [PasswordResetController::class, 'forgot'])
        ->middleware('throttle:password-forgot');
    Route::post('auth/password/reset', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:spa-auth');
    Route::post('auth/logout', [App\Modules\FAdministration\Http\Controllers\AuthController::class, 'logout'])
        ->middleware('auth:sanctum');
    // Público: imágenes revisadas; los archivos privados exigen sesión y relación (MediaController).
    Route::get('media/{media}', [MediaController::class, 'show'])->whereNumber('media');
    Route::get('technicians/{technician}/portfolio', [TechnicianProfileController::class, 'portfolio'])->whereNumber('technician');
    Route::middleware(['auth:sanctum', 'account.active'])->group(function () {
        Route::get('me', [ProfileController::class, 'show']);
        Route::patch('me', [ProfileController::class, 'update']);
        // Fase 1 del panel: cambio de contraseña pidiendo la actual; conserva esta sesión y cierra las demás.
        Route::post('me/password', [ProfileController::class, 'password'])->middleware('throttle:spa-auth');
        // Fase T1 del panel del técnico: Seguridad (los tres roles) y preferencias comunes (D-105).
        Route::post('me/sessions/revoke-others', [ProfileController::class, 'revokeOthers'])->middleware('throttle:spa-auth');
        Route::get('me/preferences', [App\Modules\FAdministration\Http\Controllers\PreferencesController::class, 'show']);
        Route::put('me/preferences', [App\Modules\FAdministration\Http\Controllers\PreferencesController::class, 'update']);
        Route::get('announcements', [AnnouncementController::class, 'index']);
        Route::post('media', [MediaController::class, 'store']); // D-46 y D-47; StoreMediaRequest autoriza por finalidad.
        Route::delete('media/{media}', [MediaController::class, 'retire'])->whereNumber('media'); // D-61: evidencia propia no adjunta.

        // Búsqueda (D-57: sin técnicos en pausa); el perfil por enlace sigue disponible.
        Route::get('technicians', [TechnicianSearchController::class, 'index']);
        Route::get('technicians/{technician}', [TechnicianProfileController::class, 'show'])->whereNumber('technician');

        // Solicitudes: el detalle valida la relación con la solicitud (titular; técnico notificado desde S4).
        Route::get(ApiPaths::SERVICE_REQUEST, [ServiceRequestController::class, 'show'])->whereNumber('serviceRequest');
        Route::middleware('role:client')->group(function () {
            // Inicio del cliente (revisión del PR #39): zona, precios de referencia y subcategorías para los atajos.
            Route::get('client/home', [App\Modules\BMatching\Http\Controllers\ClientHomeController::class, 'show']);
            // D-92: pedido con varios rubros (hasta 3), enviado en una sola transacción, y cupo de solicitudes activas.
            // Mis solicitudes (contrato S5 §10): tablero y cancelación del titular.
            Route::get('client/requests', [App\Modules\ARequests\Http\Controllers\ClientRequestBoardController::class, 'index']);
            // Fase 4 del panel final: direcciones del cliente y preferencias de comunicación.
            Route::get('client/addresses', [App\Modules\ARequests\Http\Controllers\ClientAddressController::class, 'index']);
            Route::post('client/addresses', [App\Modules\ARequests\Http\Controllers\ClientAddressController::class, 'store']);
            Route::patch('client/addresses/{address}', [App\Modules\ARequests\Http\Controllers\ClientAddressController::class, 'update'])->whereNumber('address');
            Route::delete('client/addresses/{address}', [App\Modules\ARequests\Http\Controllers\ClientAddressController::class, 'destroy'])->whereNumber('address');
            // Fase 5 del panel final (D-97): ajustes de accesibilidad y marcas de la bienvenida y del tutorial.
            Route::get('client/me/preferences', [App\Modules\FAdministration\Http\Controllers\PreferencesController::class, 'show']);
            Route::put('client/me/preferences', [App\Modules\FAdministration\Http\Controllers\PreferencesController::class, 'update']);
            Route::get('client/me/communication', [App\Modules\ARequests\Http\Controllers\ClientCommunicationController::class, 'show']);
            Route::put('client/me/communication', [App\Modules\ARequests\Http\Controllers\ClientCommunicationController::class, 'update']);
            // Fase 6 (D-98, D-99): «Mi hogar / Mi negocio», solo para clientes Premium (403 a free y a otros roles).
            Route::prefix('client')->middleware('premium')->group(function () {
                Route::get('equipment', [App\Modules\Premium\PremiumController::class, 'equipment']);
                Route::post('equipment', [App\Modules\Premium\PremiumController::class, 'storeEquipment']);
                Route::get(ApiPaths::EQUIPMENT, [App\Modules\Premium\PremiumController::class, 'showEquipment'])->whereNumber('equipment');
                Route::patch(ApiPaths::EQUIPMENT, [App\Modules\Premium\PremiumController::class, 'updateEquipment'])->whereNumber('equipment');
                Route::delete(ApiPaths::EQUIPMENT, [App\Modules\Premium\PremiumController::class, 'destroyEquipment'])->whereNumber('equipment');
                Route::get('iot/devices', [App\Modules\Premium\PremiumController::class, 'devices']);
                Route::get('iot/alerts', [App\Modules\Premium\PremiumController::class, 'alerts']);
                Route::post('iot/alerts/{alert}/request', [App\Modules\Premium\PremiumController::class, 'requestFromAlert'])->whereNumber('alert');
                Route::get('promotions', [App\Modules\Premium\PremiumController::class, 'promotions']);
                Route::get('warranties', [App\Modules\Premium\PremiumController::class, 'warranties']);
            });
            // D-101 (Fase 3): técnicos favoritos del cliente titular; guardar y quitar son idempotentes.
            Route::get('client/favorites', [App\Modules\BMatching\Http\Controllers\FavoriteTechnicianController::class, 'index']);
            Route::put('client/favorites/{technician}', [App\Modules\BMatching\Http\Controllers\FavoriteTechnicianController::class, 'store'])->whereNumber('technician');
            Route::delete('client/favorites/{technician}', [App\Modules\BMatching\Http\Controllers\FavoriteTechnicianController::class, 'destroy'])->whereNumber('technician');
            Route::post('requests/{serviceRequest}/cancellation', [App\Modules\ARequests\Http\Controllers\ClientRequestBoardController::class, 'cancel'])->whereNumber('serviceRequest');
            Route::get('orders/quota', [ServiceOrderController::class, 'quota']);
            Route::post('orders', [ServiceOrderController::class, 'store']);
            Route::get('requests', [ServiceRequestController::class, 'index']);
            Route::post('requests', [ServiceRequestController::class, 'store']);
            Route::patch(ApiPaths::SERVICE_REQUEST, [ServiceRequestController::class, 'update'])->whereNumber('serviceRequest');
            Route::post('requests/{serviceRequest}/attachments', [ServiceRequestController::class, 'attach'])->whereNumber('serviceRequest');
            Route::delete('requests/{serviceRequest}/attachments/{media}', [ServiceRequestController::class, 'detach'])
                ->whereNumber(['serviceRequest', 'media']);
            Route::post('requests/{serviceRequest}/submission', [ServiceRequestController::class, 'submit'])->whereNumber('serviceRequest');
            // S4: elección entre los que aceptaron y búsqueda alternativa tras una dirigida fallida (D-22, RN-12).
            Route::get('requests/{serviceRequest}/candidates', [SelectionController::class, 'candidates'])->whereNumber('serviceRequest');
            Route::post('requests/{serviceRequest}/selection', [SelectionController::class, 'select'])->whereNumber('serviceRequest');
            Route::post('requests/{serviceRequest}/alternative-searches', [SelectionController::class, 'alternatives'])->whereNumber('serviceRequest');
        });

        // S4: ofertas del técnico de la sesión; un técnico suspendido recibe 403 (OwnTechnician, D-32).
        Route::middleware('role:technician')->group(function () {
            Route::get('offers', [OfferController::class, 'index']);
            Route::get('offers/{offer}', [OfferController::class, 'show'])->whereNumber('offer');
            Route::post('offers/{offer}/response', [OfferController::class, 'respond'])->whereNumber('offer');
        });
        Route::middleware('technician.not_suspended')->group(function () {
            Route::get('notifications', [NotificationController::class, 'index']);
            // D-90 (NOTIF-02): marca de leída solo del dueño, adelanto de HU-S08-03.
            Route::post('notifications/read-all', [NotificationController::class, 'readAll']);
            Route::post('notifications/{notification}/read', [NotificationController::class, 'read'])->whereNumber('notification');
        });

        Route::prefix('technicians/me')->middleware('role:technician')->group(function () {
            Route::get('profile', [TechnicianProfileController::class, 'profile']);
            Route::get('home', [TechnicianProfileController::class, 'home']); // Fase T2 del panel del técnico
            // Fase T3: Mis trabajos y Mi agenda (solo lo propio; lo ajeno responde 404).
            Route::get('jobs', [TechnicianProfileController::class, 'jobs']);
            Route::get('jobs/{serviceRequest}', [TechnicianProfileController::class, 'job'])->whereNumber('serviceRequest');
            Route::get('agenda', [TechnicianProfileController::class, 'agenda']);
            Route::patch('profile', [TechnicianProfileController::class, 'updateProfile']);
            Route::post('verification-request', [TechnicianProfileController::class, 'requestVerification']); // D-50
            Route::post('documents', [TechnicianProfileController::class, 'storeDocument']);
            Route::put('availability', [TechnicianProfileController::class, 'availability']);
            Route::put('services', [TechnicianProfileController::class, 'services']);
            Route::get('stats', [TechnicianProfileController::class, 'stats']); // Fase T4
            Route::get('verification', [TechnicianProfileController::class, 'verification']); // Fase T4
            Route::patch('portfolio/order', [TechnicianProfileController::class, 'orderPortfolio']); // Fase T4
            Route::post('portfolio', [TechnicianProfileController::class, 'storePortfolio']);
            Route::patch('portfolio/{item}', [TechnicianProfileController::class, 'updatePortfolio'])->whereNumber('item');
            Route::delete('portfolio/{item}', [TechnicianProfileController::class, 'retirePortfolio'])->whereNumber('item');
        });

        Route::prefix('admin')->group(function () {
            // Fase 1 del panel: indicadores del Inicio (D-74).
            Route::get('dashboard', [AdminDashboardController::class, 'show'])->middleware('permission:dashboard.view');
            // Bloque C (D-85): estadísticas y solicitudes en solo lectura, con el mismo permiso del Inicio.
            Route::middleware('permission:dashboard.view')->group(function () {
                Route::get('statistics', [AdminInsightsController::class, 'statistics']);
                Route::get('requests', [AdminInsightsController::class, 'requests']);
                // Fase A3: detalle con las acciones de D-120, CSV de la vista filtrada, emparejamiento en vivo y alertas.
                Route::get(ApiPaths::SERVICE_REQUEST, [AdminOperationsController::class, 'request'])->whereNumber('serviceRequest');
                Route::get('requests/export', [AdminOperationsController::class, 'export']);
                Route::get('matching/live', [AdminOperationsController::class, 'live']);
                Route::get('alerts', [AdminOperationsController::class, 'alerts']);
            });
            // D-116 y D-120: cancelar con motivo y reenviar al emparejamiento. No existe la asignación manual.
            Route::middleware('permission:requests.intervene')->group(function () {
                Route::post('requests/{serviceRequest}/cancellation', [AdminOperationsController::class, 'cancel'])->whereNumber('serviceRequest');
                Route::post('requests/{serviceRequest}/rematch', [AdminOperationsController::class, 'rematch'])->whereNumber('serviceRequest');
            });
            Route::middleware('permission:catalog.manage')->group(function () {
                Route::get('specialties', [AdminCatalogController::class, 'specialties']);
                Route::post('specialties', [AdminCatalogController::class, 'storeSpecialty']);
                Route::patch('specialties/{specialty}', [AdminCatalogController::class, 'updateSpecialty'])->whereNumber('specialty');
                Route::post('subcategories', [AdminCatalogController::class, 'storeSubcategory']);
                Route::patch('subcategories/{subcategory}', [AdminCatalogController::class, 'updateSubcategory'])->whereNumber('subcategory');
                Route::get('districts', [AdminCatalogController::class, 'districts']);
                Route::post('districts', [AdminCatalogController::class, 'storeDistrict']);
                Route::patch('districts/{district}', [AdminCatalogController::class, 'updateDistrict'])->whereNumber('district');
                // D-94: Catálogo › Palabras clave del buscador.
                Route::get('keywords', [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'index']);
                Route::post('keywords', [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'store']);
                Route::get('keywords/test', [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'test']);
                Route::patch('keywords/{keyword}', [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'update'])
                    ->whereNumber('keyword');
                Route::get('keyword-misses', [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'misses']);
                Route::get('keyword-suggestions', [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'suggestions']);
                Route::post('keyword-suggestions/{suggestion}/approval',
                    [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'approve'])->whereNumber('suggestion');
                Route::delete('keyword-suggestions/{suggestion}',
                    [App\Modules\FAdministration\Http\Controllers\AdminKeywordController::class, 'discard'])->whereNumber('suggestion');
            });
            Route::middleware('permission:announcements.manage')->group(function () {
                Route::get('announcements', [AdminAnnouncementController::class, 'index']);
                Route::post('announcements', [AdminAnnouncementController::class, 'store']);
                Route::patch('announcements/{announcement}', [AdminAnnouncementController::class, 'update']);
                Route::post('announcements/{announcement}/publication', [AdminAnnouncementController::class, 'publish']);
                Route::delete('announcements/{announcement}', [AdminAnnouncementController::class, 'retire']);
                // D-83: despublicar y orden del carrusel por audiencia.
                Route::delete('announcements/{announcement}/publication', [AdminAnnouncementController::class, 'unpublish']);
                Route::put('announcements/order', [AdminAnnouncementController::class, 'reorder']);
                // D-84: restaurar un retirado y eliminar de forma definitiva.
                Route::post('announcements/{announcement}/restoration', [AdminAnnouncementController::class, 'restore']);
                Route::delete('announcements/{announcement}/permanent', [AdminAnnouncementController::class, 'destroy']);
                Route::post('announcements/{announcement}/duplicates', [AnnouncementController::class, 'duplicate']);
            });
            // Bloque C (D-85): usuarios; toda acción exige motivo y queda auditada.
            Route::prefix('users')->middleware('permission:users.manage')->group(function () {
                Route::get('/', [AdminUserController::class, 'index']);
                Route::post('/', [AdminUserController::class, 'store']);
                Route::get(ApiPaths::USER, [AdminUserController::class, 'show'])->whereNumber('user');
                Route::patch(ApiPaths::USER, [AdminUserController::class, 'update'])->whereNumber('user');
                Route::delete(ApiPaths::USER, [AdminUserController::class, 'destroy'])->whereNumber('user');
                Route::post('{user}/block', [AdminUserController::class, 'block'])->whereNumber('user');
                // Fase 6 (D-98): plan del cliente, con motivo y auditoría.
                Route::patch('{user}/plan', [AdminUserController::class, 'plan'])->whereNumber('user');
                Route::post('{user}/unblock', [AdminUserController::class, 'unblock'])->whereNumber('user');
                Route::post('{user}/access-reset', [AdminUserController::class, 'resetAccess'])->whereNumber('user');
                Route::delete('{user}/sessions', [AdminUserController::class, 'closeSessions'])->whereNumber('user');
                Route::post('{user}/activation-link', [AdminUserController::class, 'activationLink'])->whereNumber('user');
                // Fase A4: pestañas del detalle y «Mostrar» el teléfono (D-127).
                Route::get('{user}/activity', [AdminUserController::class, 'activity'])->whereNumber('user');
                Route::get('{user}/requests', [AdminUserController::class, 'requests'])->whereNumber('user');
                Route::get('{user}/offers', [AdminUserController::class, 'offers'])->whereNumber('user');
                Route::get('{user}/audit', [AdminUserController::class, 'audit'])->whereNumber('user');
                Route::post('{user}/phone-reveal', [AdminUserController::class, 'revealPhone'])->whereNumber('user');
            });
            Route::prefix('technicians')->middleware('permission:technicians.verify')->group(function () {
                Route::get('/', [AdminTechnicianController::class, 'index']);
                // Fase A4: desempeño de 30 días (D-126) y vista previa segura de un documento.
                Route::get('performance', [AdminTechnicianController::class, 'performance']);
                Route::get('{technician}/documents/{document}/preview', [AdminTechnicianController::class, 'preview'])
                    ->whereNumber('technician')->whereNumber('document');
                Route::get('{technician}', [AdminTechnicianController::class, 'show'])->whereNumber('technician');
                Route::post('{technician}/reviews', [AdminTechnicianController::class, 'review'])->whereNumber('technician');
                // D-32 y D-50: suspensión y reactivación con motivo; sin pantalla hasta el Sprint 7.
                Route::post('{technician}/suspension', [AdminTechnicianController::class, 'suspend'])->whereNumber('technician');
                Route::post('{technician}/reactivation', [AdminTechnicianController::class, 'reactivate'])->whereNumber('technician');
            });
        });
    });
});
