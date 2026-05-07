"""Add skus table

Revision ID: 003
Revises: 002
Create Date: 2026-04-22 21:10:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '003'
down_revision: Union[str, None] = '002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('skus',
        sa.Column('id', sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column('spu_name', sa.String(length=200), nullable=False),
        sa.Column('sku_code', sa.String(length=100), nullable=False),
        sa.Column('barcode', sa.String(length=100), nullable=True),
        sa.Column('category_id', sa.BigInteger(), nullable=False),
        sa.Column('spec_json', sa.JSON(), nullable=True),
        sa.Column('unit', sa.String(length=20), nullable=False, default='件'),
        sa.Column('cost_price', sa.Numeric(precision=19, scale=4), nullable=False, default=0),
        sa.Column('sale_price', sa.Numeric(precision=19, scale=4), nullable=False, default=0),
        sa.Column('weight_kg', sa.Numeric(precision=10, scale=3), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('images', sa.JSON(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, default=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('sku_code'),
        sa.ForeignKeyConstraint(['category_id'], ['categories.id'], ondelete='RESTRICT')
    )
    op.create_index(op.f('ix_skus_category_id'), 'skus', ['category_id'], unique=False)
    op.create_index(op.f('ix_skus_sku_code'), 'skus', ['sku_code'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_skus_sku_code'), table_name='skus')
    op.drop_index(op.f('ix_skus_category_id'), table_name='skus')
    op.drop_table('skus')
