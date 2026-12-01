from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from apps.core.views_reports import dashboard_stats_view, reports_valuation_view, reports_turnover_alerts_view

urlpatterns = [
    path('admin/', admin.site.urls),

    # Core & Auth & RBAC
    path('api/auth/', include('apps.core.urls')),

    # Analytics & Reports endpoints
    path('api/dashboard/stats/', dashboard_stats_view, name='dashboard_stats'),
    path('api/reports/valuation/', reports_valuation_view, name='reports_valuation'),
    path('api/reports/turnover-alerts/', reports_turnover_alerts_view, name='reports_turnover_alerts'),

    # Domain APIs
    path('api/warehouses/', include('apps.warehouses.urls')),
    path('api/inventory/', include('apps.inventory.urls')),
    path('api/inbound/', include('apps.inbound.urls')),
    path('api/putaway/', include('apps.putaway.urls')),
    path('api/dispatch/', include('apps.dispatch.urls')),
    path('api/picking/', include('apps.picking.urls')),
    path('api/quarantine/', include('apps.quarantine.urls')),
    path('api/finance/', include('apps.finance.urls')),
    path('api/drive-tasks/', include('apps.drive_tasks.urls')),

    # OpenAPI / Swagger Documentation
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
]
