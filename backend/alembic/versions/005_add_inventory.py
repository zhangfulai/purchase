"""Add inventory tables

Revision ID: 005
Revises: 004
Create Date: 2026-04-23

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '005'
down_revision = '004'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'inventory',
        sa.Column('id', sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column('sku_id', sa.BigInteger(), nullable=False),
        sa.Column('quantity', sa.Numeric(precision=19, scale=4), nullable=False, server_default='0'),
        sa.Column('available_quantity', sa.Numeric(precision=19, scale=4), nullable=False, server_default='0'),
        sa.Column('reserved_quantity', sa.Numeric(precision=19, scale=4), nullable=False, server_default='0'),
        sa.Column('warehouse_location', sa.String(100), nullable=True),
        sa.Column('warning_threshold', sa.Numeric(precision=19, scale=4), server_default='0'),
        sa.Column('remark', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['sku_id'], ['skus.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('sku_id')
    )

    op.create_table(
        'inventory_logs',
        sa.Column('id', sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column('sku_id', sa.BigInteger(), nullable=False),
        sa.Column('change_type', sa.String(20), nullable=False),
        sa.Column('quantity_change', sa.Numeric(precision=19, scale=4), nullable=False),
        sa.Column('quantity_before', sa.Numeric(precision=19, scale=4), nullable=False),
        sa.Column('quantity_after', sa.Numeric(precision=19, scale=4), nullable=False),
        sa.Column('reference_type', sa.String(50), nullable=True),
        sa.Column('reference_id', sa.BigInteger(), nullable=True),
        sa.Column('operator_id', sa.BigInteger(), nullable=True),
        sa.Column('remark', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['sku_id'], ['skus.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['operator_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_table(
        'purchase_orders',
        sa.Column('id', sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column('order_no', sa.String(50), nullable=False),
        sa.Column('dealer_id', sa.BigInteger(), nullable=False),
        sa.Column('status', sa.Enum('draft', 'pending', 'approved', 'partial', 'completed', 'cancelled', name='purchase_status'), nullable=False, server_default='draft'),
        sa.Column('total_amount', sa.Numeric(precision=19, scale=4), nullable=False, server_default='0'),
        sa.Column('total_quantity', sa.Numeric(precision=19, scale=4), nullable=False, server_default='0'),
        sa.Column('order_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('expected_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('remark', sa.Text(), nullable=True),
        sa.Column('created_by', sa.BigInteger(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['dealer_id'], ['dealers.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('order_no')
    )

    op.create_table(
        'purchase_order_items',
        sa.Column('id', sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column('order_id', sa.BigInteger(), nullable=False),
        sa.Column('sku_id', sa.BigInteger(), nullable=False),
        sa.Column('quantity', sa.Numeric(precision=19, scale=4), nullable=False),
        sa.Column('received_quantity', sa.Numeric(precision=19, scale=4), nullable=False, server_default='0'),
        sa.Column('unit_price', sa.Numeric(precision=19, scale=4), nullable=False),
        sa.Column('total_price', sa.Numeric(precision=19, scale=4), nullable=False),
        sa.Column('remark', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['order_id'], ['purchase_orders.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['sku_id'], ['skus.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('purchase_order_items')
    op.drop_table('purchase_orders')
    op.drop_table('inventory_logs')
    op.drop_table('inventory')
    op.execute("DROP TYPE IF EXISTS purchase_status")
