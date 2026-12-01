from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.db.models import Sum, F, Count
from apps.inventory.models import StockItem, ItemCatalog, StorageCategory
from apps.warehouses.models import Warehouse, Shelf
from apps.dispatch.models import AllocationRequest, DispatchDocument
from apps.quarantine.models import QuarantineRecord
from apps.inbound.models import ReceivingDocument
from apps.finance.models import ReliefBankAccount

@api_view(['GET'])
@permission_classes([AllowAny])
def dashboard_stats_view(request):
    total_units = StockItem.objects.aggregate(total=Sum('quantity'))['total'] or 0
    total_val = sum(s.total_value for s in StockItem.objects.all())
    
    total_cap = sum(w.total_capacity for w in Warehouse.objects.all()) or 1
    used_cap = sum(s.used_capacity for s in Shelf.objects.all())
    cap_percent = round((used_cap / total_cap) * 100, 1)

    pending_requests = AllocationRequest.objects.filter(status__in=['pending', 'allocated']).count()
    quarantined_items = QuarantineRecord.objects.filter(status__in=['testing', 'pending_decision']).count()
    inbound_count = ReceivingDocument.objects.count()
    dispatch_count = DispatchDocument.objects.count()

    total_bank_balance = sum(b.balance for b in ReliefBankAccount.objects.all())

    # Alerts summary
    low_stock_count = 0
    for cat in ItemCatalog.objects.all():
        tot = sum(s.quantity for s in cat.stock_batches.all())
        if tot <= cat.min_stock:
            low_stock_count += 1

    return Response({
        'total_units': total_units,
        'total_valuation': total_val,
        'capacity_percentage': min(100, cap_percent),
        'used_capacity': used_cap,
        'total_capacity': total_cap,
        'pending_requests': pending_requests,
        'quarantined_items': quarantined_items,
        'inbound_receipts': inbound_count,
        'dispatches': dispatch_count,
        'total_bank_balance': total_bank_balance,
        'low_stock_alerts': low_stock_count,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def reports_valuation_view(request):
    stocks = StockItem.objects.select_related('catalog_item', 'catalog_item__category', 'warehouse').all()
    categories_breakdown = {}
    warehouses_breakdown = {}

    for s in stocks:
        cname = s.catalog_item.category.name if s.catalog_item.category else 'سایر'
        wname = s.warehouse.name
        val = s.total_value
        qty = s.quantity

        if cname not in categories_breakdown:
            categories_breakdown[cname] = {'count': 0, 'quantity': 0, 'value': 0}
        categories_breakdown[cname]['count'] += 1
        categories_breakdown[cname]['quantity'] += qty
        categories_breakdown[cname]['value'] += val

        if wname not in warehouses_breakdown:
            warehouses_breakdown[wname] = {'count': 0, 'quantity': 0, 'value': 0}
        warehouses_breakdown[wname]['count'] += 1
        warehouses_breakdown[wname]['quantity'] += qty
        warehouses_breakdown[wname]['value'] += val

    return Response({
        'categories_breakdown': categories_breakdown,
        'warehouses_breakdown': warehouses_breakdown,
        'total_valuation': sum(s.total_value for s in stocks),
        'total_quantity': sum(s.quantity for s in stocks),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def reports_turnover_alerts_view(request):
    low_stock = []
    for cat in ItemCatalog.objects.all():
        tot = sum(s.quantity for s in cat.stock_batches.all())
        if tot <= cat.min_stock:
            low_stock.append({
                'sku': cat.sku,
                'name': cat.name,
                'category': cat.category.name if cat.category else '',
                'current_stock': tot,
                'min_stock': cat.min_stock,
                'status': 'بحرانی' if tot == 0 else 'هشدار کم‌موجودی'
            })

    expiring_soon = []
    # All batches with expiry date
    for s in StockItem.objects.exclude(expiry_date=''):
        expiring_soon.append({
            'sku': s.catalog_item.sku,
            'name': s.catalog_item.name,
            'batch_number': s.batch_number,
            'quantity': s.quantity,
            'warehouse': s.warehouse.name,
            'location': s.location_label,
            'expiry_date': s.expiry_date,
        })

    return Response({
        'low_stock_items': low_stock,
        'expiring_items': expiring_soon,
    })
