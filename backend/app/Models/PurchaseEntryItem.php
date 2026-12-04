<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PurchaseEntryItem extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'quantity' => 'float',
        'bonus_quantity' => 'float',
        'unit_purchase_price' => 'float',
        'previous_purchase_price' => 'float',
        'new_sale_price' => 'float',
        'subtotal' => 'float',
    ];

    public function purchaseEntry(): BelongsTo
    {
        return $this->belongsTo(PurchaseEntry::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function lot(): BelongsTo
    {
        return $this->belongsTo(ProductLot::class, 'product_lot_id');
    }
}

