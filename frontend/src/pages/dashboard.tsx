import { useQuery } from '@tanstack/react-query'
import { Card, Statistic, Row, Col, Empty, Typography } from 'antd'
import {
  ShoppingCartOutlined,
  ShopOutlined,
  AppstoreOutlined,
  TruckOutlined,
} from '@ant-design/icons'

const { Title } = Typography

const statCards = [
  {
    title: '今日采购额',
    icon: <ShoppingCartOutlined style={{ color: '#1890ff', fontSize: 24 }} />,
    key: 'today_purchase',
    prefix: '¥',
  },
  {
    title: '今日销售额',
    icon: <ShopOutlined style={{ color: '#52c41a', fontSize: 24 }} />,
    key: 'today_sale',
    prefix: '¥',
  },
  {
    title: '库存 SKU 数',
    icon: <AppstoreOutlined style={{ color: '#faad14', fontSize: 24 }} />,
    key: 'sku_count',
  },
  {
    title: '经销商数',
    icon: <TruckOutlined style={{ color: '#eb2f96', fontSize: 24 }} />,
    key: 'dealer_count',
  },
]

export function DashboardPage() {
  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      return {
        today_purchase: 0,
        today_sale: 0,
        sku_count: 0,
        dealer_count: 0,
      }
    },
  })

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        数据概览
      </Title>

      <Row gutter={[16, 16]}>
        {statCards.map((card) => (
          <Col xs={24} sm={12} lg={6} key={card.key}>
            <Card>
              <Statistic
                title={card.title}
                value={stats?.[card.key as keyof typeof stats] ?? 0}
                prefix={card.prefix}
                valueStyle={{ fontSize: 28, fontWeight: 600 }}
              />
              <div style={{ marginTop: 8 }}>{card.icon}</div>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="库存预警">
            <Empty description="暂无预警商品" />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="最近采购单">
            <Empty description="暂无数据" />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
