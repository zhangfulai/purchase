import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Statistic,
  Typography,
  message,
  Badge,
  Row,
  Col,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  HistoryOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons'

const { Title } = Typography

interface SKU {
  id: number
  spu_name: string
  sku_code: string
}

interface InventoryItem {
  id: number
  sku_id: number
  sku_name: string
  sku_code: string
  quantity: number
  available_quantity: number
  reserved_quantity: number
  warehouse_location: string | null
  warning_threshold: number
  remark: string | null
  created_at: string
  updated_at: string
}

interface InventoryLog {
  id: number
  sku_name: string
  change_type: string
  quantity_change: number
  quantity_before: number
  quantity_after: number
  reference_type: string | null
  operator_name: string | null
  remark: string | null
  created_at: string
}

const changeTypeMap: Record<string, string> = {
  purchase_in: '采购入库',
  sale_out: '销售出库',
  adjust: '库存调整',
  check: '盘点',
}

export function InventoryPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLogModalOpen, setIsLogModalOpen] = useState(false)
  const [selectedInv, setSelectedInv] = useState<InventoryItem | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [warningOnly, setWarningOnly] = useState(false)
  const [form] = Form.useForm()

  const { data: inventory, isLoading } = useQuery({
    queryKey: ['inventory', searchKeyword, warningOnly],
    queryFn: async () => {
      const res = await api.get('/inventory', {
        params: {
          keyword: searchKeyword || undefined,
          warning_only: warningOnly || undefined,
        },
      })
      return res.data.data as InventoryItem[]
    },
  })

  const { data: skus } = useQuery({
    queryKey: ['skus-all'],
    queryFn: async () => {
      const res = await api.get('/skus')
      return res.data.data as SKU[]
    },
  })

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ['inventory-logs', selectedInv?.id],
    queryFn: async () => {
      if (!selectedInv) return []
      const res = await api.get(`/inventory/${selectedInv.id}/logs`)
      return res.data.data as InventoryLog[]
    },
    enabled: !!selectedInv && isLogModalOpen,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/inventory', data),
    onSuccess: () => {
      message.success('创建成功')
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setIsModalOpen(false)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '创建失败')
    },
  })

  const adjustMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      api.post(`/inventory/${id}/adjust`, null, { params: data }),
    onSuccess: () => {
      message.success('调整成功')
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setIsModalOpen(false)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '调整失败')
    },
  })

  const handleSubmit = (values: any) => {
    if (selectedInv) {
      adjustMutation.mutate({
        id: selectedInv.id,
        data: {
          quantity_change: values.quantity_change,
          change_type: values.change_type,
          remark: values.remark,
        },
      })
    } else {
      createMutation.mutate(values)
    }
  }

  const handleAdd = () => {
    setSelectedInv(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleAdjust = (item: InventoryItem) => {
    setSelectedInv(item)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleViewLogs = (item: InventoryItem) => {
    setSelectedInv(item)
    setIsLogModalOpen(true)
  }

  const columns = [
    {
      title: 'SKU编码',
      dataIndex: 'sku_code',
      key: 'sku_code',
      width: 120,
    },
    {
      title: '商品名称',
      dataIndex: 'sku_name',
      key: 'sku_name',
    },
    {
      title: '库存数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 100,
      render: (v: number, record: InventoryItem) => {
        const isWarning = record.warning_threshold > 0 && v <= record.warning_threshold
        return (
          <Space>
            {v}
            {isWarning && <WarningOutlined style={{ color: '#ff4d4f' }} />}
          </Space>
        )
      },
    },
    {
      title: '可用数量',
      dataIndex: 'available_quantity',
      key: 'available_quantity',
      width: 100,
    },
    {
      title: '预留数量',
      dataIndex: 'reserved_quantity',
      key: 'reserved_quantity',
      width: 100,
    },
    {
      title: '库位',
      dataIndex: 'warehouse_location',
      key: 'warehouse_location',
      width: 120,
      render: (v: string | null) => v || '-',
    },
    {
      title: '预警阈值',
      dataIndex: 'warning_threshold',
      key: 'warning_threshold',
      width: 100,
      render: (v: number) => v > 0 ? v : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: InventoryItem) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleAdjust(record)}>
            调整
          </Button>
          <Button type="link" icon={<HistoryOutlined />} onClick={() => handleViewLogs(record)}>
            流水
          </Button>
        </Space>
      ),
    },
  ]

  const logColumns = [
    { title: '时间', dataIndex: 'created_at', key: 'created_at', width: 180 },
    { title: '类型', dataIndex: 'change_type', key: 'change_type', width: 100, render: (v: string) => changeTypeMap[v] || v },
    { title: '变动', dataIndex: 'quantity_change', key: 'quantity_change', width: 100, render: (v: number) => (v > 0 ? `+${v}` : v) },
    { title: '变动前', dataIndex: 'quantity_before', key: 'quantity_before', width: 100 },
    { title: '变动后', dataIndex: 'quantity_after', key: 'quantity_after', width: 100 },
    { title: '操作人', dataIndex: 'operator_name', key: 'operator_name', width: 120, render: (v: string | null) => v || '-' },
    { title: '备注', dataIndex: 'remark', key: 'remark', render: (v: string | null) => v || '-' },
  ]

  const warningCount = inventory?.filter(
    (item) => item.warning_threshold > 0 && item.quantity <= item.warning_threshold
  ).length || 0

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>
          库存管理
          {warningCount > 0 && (
            <Badge count={warningCount} style={{ marginLeft: 12, backgroundColor: '#ff4d4f' }} />
          )}
        </Title>
        <Space>
          <Input
            placeholder="搜索 SKU 编码或名称"
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={() => queryClient.invalidateQueries({ queryKey: ['inventory'] })}
            style={{ width: 240 }}
            allowClear
          />
          <Button onClick={() => setWarningOnly(!warningOnly)} type={warningOnly ? 'primary' : 'default'}>
            {warningOnly ? '全部' : '仅预警'}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增库存
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="库存 SKU 数" value={inventory?.length || 0} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="预警 SKU 数" value={warningCount} valueStyle={{ color: '#ff4d4f' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总库存数量"
              value={inventory?.reduce((sum, item) => sum + item.quantity, 0) || 0}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总可用数量"
              value={inventory?.reduce((sum, item) => sum + item.available_quantity, 0) || 0}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Table
          dataSource={inventory}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          size="middle"
          scroll={{ x: 900 }}
        />
      </Card>

      <Modal
        title={selectedInv ? '库存调整' : '新增库存'}
        open={isModalOpen}
        onCancel={() => { setIsModalOpen(false); setSelectedInv(null); form.resetFields() }}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending || adjustMutation.isPending}
        destroyOnClose
        width={560}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          {!selectedInv ? (
            <Form.Item name="sku_id" label="SKU" rules={[{ required: true, message: '请选择 SKU' }]}>
              <Select
                placeholder="请选择 SKU"
                options={skus?.map((s) => ({ label: `${s.sku_code} - ${s.spu_name}`, value: s.id }))}
                showSearch
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
              />
            </Form.Item>
          ) : (
            <Form.Item label="SKU">
              <Input value={`${selectedInv.sku_code} - ${selectedInv.sku_name}`} disabled />
            </Form.Item>
          )}

          {selectedInv ? (
            <>
              <Form.Item name="quantity_change" label="调整数量" rules={[{ required: true, message: '请输入调整数量' }]}>
                <InputNumber style={{ width: '100%' }} precision={4} placeholder="正数为入库，负数为出库" />
              </Form.Item>
              <Form.Item name="change_type" label="调整类型" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: '采购入库', value: 'purchase_in' },
                    { label: '销售出库', value: 'sale_out' },
                    { label: '库存调整', value: 'adjust' },
                    { label: '盘点', value: 'check' },
                  ]}
                />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item name="quantity" label="初始数量" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={0} precision={4} />
              </Form.Item>
              <Form.Item name="warehouse_location" label="库位">
                <Input placeholder="请输入库位" />
              </Form.Item>
            </>
          )}

          <Form.Item name="warning_threshold" label="预警阈值">
            <InputNumber style={{ width: '100%' }} min={0} precision={4} placeholder="低于此值将触发预警" />
          </Form.Item>

          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="库存流水"
        open={isLogModalOpen}
        onCancel={() => { setIsLogModalOpen(false); setSelectedInv(null) }}
        footer={null}
        width={900}
        destroyOnClose
      >
        <Table
          dataSource={logs}
          columns={logColumns}
          rowKey="id"
          loading={logsLoading}
          pagination={{ pageSize: 10 }}
          size="small"
        />
      </Modal>
    </div>
  )
}
