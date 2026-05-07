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
  DatePicker,
  Space,
  Tag,
  Typography,
  message,
  Divider,
  Descriptions,
  Popconfirm,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  CheckOutlined,
  CloseOutlined,
  SendOutlined,
  InboxOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'

const { Title, Text } = Typography

interface Dealer {
  id: number
  name: string
  code: string
}

interface SKU {
  id: number
  spu_name: string
  sku_code: string
}

interface PurchaseOrderItem {
  id: number
  sku_id: number
  sku_name: string
  sku_code: string
  quantity: number
  received_quantity: number
  unit_price: number
  total_price: number
  remark: string | null
}

interface PurchaseOrder {
  id: number
  order_no: string
  dealer_id: number
  dealer_name: string
  dealer_code: string
  status: string
  total_amount: number
  total_quantity: number
  order_date: string
  expected_date: string | null
  remark: string | null
  creator_name: string | null
  created_at: string
  updated_at: string
  items: PurchaseOrderItem[]
}

const statusMap: Record<string, { label: string; color: string }> = {
  draft: { label: '草稿', color: 'default' },
  pending: { label: '待审批', color: 'processing' },
  approved: { label: '已审批', color: 'success' },
  partial: { label: '部分入库', color: 'warning' },
  completed: { label: '已完成', color: 'blue' },
  cancelled: { label: '已取消', color: 'error' },
}

export function PurchasesPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isReceiveOpen, setIsReceiveOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [form] = Form.useForm()
  const [receiveForm] = Form.useForm()
  const [items, setItems] = useState<Array<{ sku_id?: number; quantity?: number; unit_price?: number; remark?: string; key: number }>>([])

  const { data: orders, isLoading } = useQuery({
    queryKey: ['purchase-orders', searchKeyword, statusFilter],
    queryFn: async () => {
      const res = await api.get('/purchases', {
        params: {
          keyword: searchKeyword || undefined,
          status: statusFilter || undefined,
        },
      })
      return res.data.data as PurchaseOrder[]
    },
  })

  const { data: dealers } = useQuery({
    queryKey: ['dealers-all'],
    queryFn: async () => {
      const res = await api.get('/dealers', { params: { limit: 999 } })
      return res.data.data as Dealer[]
    },
  })

  const { data: skus } = useQuery({
    queryKey: ['skus-all'],
    queryFn: async () => {
      const res = await api.get('/skus', { params: { limit: 999 } })
      return res.data.data as SKU[]
    },
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/purchases', data),
    onSuccess: () => {
      message.success('创建成功')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
      setIsModalOpen(false)
      form.resetFields()
      setItems([])
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '创建失败')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => api.put(`/purchases/${id}`, data),
    onSuccess: () => {
      message.success('更新成功')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
      setIsModalOpen(false)
      form.resetFields()
      setItems([])
      setSelectedOrder(null)
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '更新失败')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/purchases/${id}`),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '删除失败')
    },
  })

  const submitMutation = useMutation({
    mutationFn: (id: number) => api.post(`/purchases/${id}/submit`),
    onSuccess: () => {
      message.success('提交成功')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '提交失败')
    },
  })

  const approveMutation = useMutation({
    mutationFn: (id: number) => api.post(`/purchases/${id}/approve`),
    onSuccess: () => {
      message.success('审批通过')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '审批失败')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (id: number) => api.post(`/purchases/${id}/cancel`),
    onSuccess: () => {
      message.success('已取消')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '取消失败')
    },
  })

  const receiveMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => api.post(`/purchases/${id}/receive`, data),
    onSuccess: () => {
      message.success('入库成功')
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })
      setIsReceiveOpen(false)
      receiveForm.resetFields()
      setSelectedOrder(null)
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '入库失败')
    },
  })

  const handleAdd = () => {
    setSelectedOrder(null)
    form.resetFields()
    setItems([{ key: Date.now() }])
    setIsModalOpen(true)
  }

  const handleEdit = (order: PurchaseOrder) => {
    setSelectedOrder(order)
    form.setFieldsValue({
      dealer_id: order.dealer_id,
      order_date: dayjs(order.order_date),
      expected_date: order.expected_date ? dayjs(order.expected_date) : null,
      remark: order.remark,
    })
    setItems(
      order.items.map((item) => ({
        key: item.id,
        sku_id: item.sku_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        remark: item.remark || '',
      }))
    )
    setIsModalOpen(true)
  }

  const handleView = (order: PurchaseOrder) => {
    setSelectedOrder(order)
    setIsDetailOpen(true)
  }

  const handleReceive = (order: PurchaseOrder) => {
    setSelectedOrder(order)
    receiveForm.resetFields()
    setIsReceiveOpen(true)
  }

  const handleSubmit = (values: any) => {
    const data = {
      dealer_id: values.dealer_id,
      order_date: values.order_date?.toISOString(),
      expected_date: values.expected_date?.toISOString() || null,
      remark: values.remark,
      items: items
        .filter((item) => item.sku_id && item.quantity && item.unit_price)
        .map((item) => ({
          sku_id: item.sku_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          remark: item.remark,
        })),
    }

    if (data.items.length === 0) {
      message.error('请至少添加一个商品项')
      return
    }

    if (selectedOrder) {
      updateMutation.mutate({ id: selectedOrder.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleReceiveSubmit = (values: any) => {
    if (!selectedOrder) return
    const receiveItems = Object.entries(values.items || {})
      .filter(([_, v]: [string, any]) => v && v.receive_quantity > 0)
      .map(([itemId, v]: [string, any]) => ({
        item_id: Number(itemId),
        receive_quantity: v.receive_quantity,
        remark: v.remark,
      }))

    if (receiveItems.length === 0) {
      message.error('请至少选择一个商品入库')
      return
    }

    receiveMutation.mutate({
      id: selectedOrder.id,
      data: { items: receiveItems },
    })
  }

  const addItem = () => {
    setItems([...items, { key: Date.now() }])
  }

  const removeItem = (key: number) => {
    setItems(items.filter((item) => item.key !== key))
  }

  const updateItem = (key: number, field: string, value: any) => {
    setItems(items.map((item) => (item.key === key ? { ...item, [field]: value } : item)))
  }

  const columns = [
    {
      title: '采购单号',
      dataIndex: 'order_no',
      key: 'order_no',
      width: 160,
    },
    {
      title: '经销商',
      dataIndex: 'dealer_name',
      key: 'dealer_name',
      render: (v: string, record: PurchaseOrder) => `${record.dealer_code} - ${v}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v: string) => {
        const s = statusMap[v] || { label: v, color: 'default' }
        return <Tag color={s.color}>{s.label}</Tag>
      },
    },
    {
      title: '总金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      width: 120,
      render: (v: number) => `¥${v?.toFixed(2) || '0.00'}`,
    },
    {
      title: '总数量',
      dataIndex: 'total_quantity',
      key: 'total_quantity',
      width: 100,
    },
    {
      title: '采购日期',
      dataIndex: 'order_date',
      key: 'order_date',
      width: 160,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '创建人',
      dataIndex: 'creator_name',
      key: 'creator_name',
      width: 100,
      render: (v: string | null) => v || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      render: (_: any, record: PurchaseOrder) => {
        const actions = []
        if (record.status === 'draft') {
          actions.push(
            <Button key="edit" type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
              编辑
            </Button>,
            <Button key="submit" type="link" size="small" icon={<SendOutlined />} onClick={() => submitMutation.mutate(record.id)}>
              提交
            </Button>,
            <Popconfirm key="delete" title="确认删除？" onConfirm={() => deleteMutation.mutate(record.id)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
            </Popconfirm>
          )
        }
        if (record.status === 'pending') {
          actions.push(
            <Button key="approve" type="link" size="small" icon={<CheckOutlined />} onClick={() => approveMutation.mutate(record.id)}>
              审批
            </Button>,
            <Button key="cancel" type="link" size="small" danger icon={<CloseOutlined />} onClick={() => cancelMutation.mutate(record.id)}>
              取消
            </Button>
          )
        }
        if (record.status === 'approved' || record.status === 'partial') {
          actions.push(
            <Button key="receive" type="link" size="small" icon={<InboxOutlined />} onClick={() => handleReceive(record)}>
              入库
            </Button>,
            <Button key="cancel" type="link" size="small" danger icon={<CloseOutlined />} onClick={() => cancelMutation.mutate(record.id)}>
              取消
            </Button>
          )
        }
        actions.push(
          <Button key="view" type="link" size="small" icon={<EyeOutlined />} onClick={() => handleView(record)}>
            详情
          </Button>
        )
        return <Space wrap>{actions}</Space>
      },
    },
  ]

  const itemColumns = [
    { title: 'SKU编码', dataIndex: 'sku_code', key: 'sku_code', width: 120 },
    { title: '商品名称', dataIndex: 'sku_name', key: 'sku_name' },
    { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 100 },
    { title: '已入库', dataIndex: 'received_quantity', key: 'received_quantity', width: 100 },
    { title: '单价', dataIndex: 'unit_price', key: 'unit_price', width: 120, render: (v: number) => `¥${v?.toFixed(2)}` },
    { title: '总价', dataIndex: 'total_price', key: 'total_price', width: 120, render: (v: number) => `¥${v?.toFixed(2)}` },
    { title: '备注', dataIndex: 'remark', key: 'remark', render: (v: string | null) => v || '-' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>采购管理</Title>
        <Space>
          <Input
            placeholder="搜索采购单号"
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={() => queryClient.invalidateQueries({ queryKey: ['purchase-orders'] })}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="状态筛选"
            allowClear
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            style={{ width: 140 }}
            options={[
              { label: '草稿', value: 'draft' },
              { label: '待审批', value: 'pending' },
              { label: '已审批', value: 'approved' },
              { label: '部分入库', value: 'partial' },
              { label: '已完成', value: 'completed' },
              { label: '已取消', value: 'cancelled' },
            ]}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增采购单
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          dataSource={orders}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          size="middle"
          scroll={{ x: 1100 }}
        />
      </Card>

      {/* 新增/编辑弹窗 */}
      <Modal
        title={selectedOrder ? '编辑采购单' : '新增采购单'}
        open={isModalOpen}
        onCancel={() => { setIsModalOpen(false); setSelectedOrder(null); form.resetFields(); setItems([]) }}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        destroyOnClose
        width={800}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="dealer_id" label="经销商" rules={[{ required: true, message: '请选择经销商' }]} style={{ width: 280 }}>
              <Select
                placeholder="请选择经销商"
                options={dealers?.map((d) => ({ label: `${d.code} - ${d.name}`, value: d.id }))}
                showSearch
                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              />
            </Form.Item>
            <Form.Item name="order_date" label="采购日期" rules={[{ required: true }]} style={{ width: 220 }}>
              <DatePicker style={{ width: '100%' }} showTime />
            </Form.Item>
            <Form.Item name="expected_date" label="预计到货日期" style={{ width: 220 }}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Space>

          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="请输入备注" />
          </Form.Item>

          <Divider>采购商品</Divider>

          {items.map((item) => (
            <Space key={item.key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
              <Select
                placeholder="选择SKU"
                style={{ width: 240 }}
                value={item.sku_id}
                onChange={(v) => updateItem(item.key, 'sku_id', v)}
                options={skus?.map((s) => ({ label: `${s.sku_code} - ${s.spu_name}`, value: s.id }))}
                showSearch
                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              />
              <InputNumber
                placeholder="数量"
                style={{ width: 120 }}
                min={0.0001}
                precision={4}
                value={item.quantity}
                onChange={(v) => updateItem(item.key, 'quantity', v)}
              />
              <InputNumber
                placeholder="单价"
                style={{ width: 120 }}
                min={0}
                precision={4}
                value={item.unit_price}
                onChange={(v) => updateItem(item.key, 'unit_price', v)}
              />
              <Input
                placeholder="备注"
                style={{ width: 160 }}
                value={item.remark}
                onChange={(e) => updateItem(item.key, 'remark', e.target.value)}
              />
              {items.length > 1 && (
                <Button type="link" danger onClick={() => removeItem(item.key)}>
                  删除
                </Button>
              )}
            </Space>
          ))}
          <Button type="dashed" onClick={addItem} block style={{ marginTop: 8 }}>
            + 添加商品
          </Button>

          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <Text strong>
              总金额: ¥{
                items
                  .reduce((sum, item) => sum + (item.quantity || 0) * (item.unit_price || 0), 0)
                  .toFixed(2)
              }
            </Text>
          </div>
        </Form>
      </Modal>

      {/* 详情弹窗 */}
      <Modal
        title="采购单详情"
        open={isDetailOpen}
        onCancel={() => { setIsDetailOpen(false); setSelectedOrder(null) }}
        footer={null}
        width={900}
        destroyOnClose
      >
        {selectedOrder && (
          <div style={{ marginTop: 16 }}>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="采购单号">{selectedOrder.order_no}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusMap[selectedOrder.status]?.color || 'default'}>
                  {statusMap[selectedOrder.status]?.label || selectedOrder.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="经销商">{selectedOrder.dealer_code} - {selectedOrder.dealer_name}</Descriptions.Item>
              <Descriptions.Item label="创建人">{selectedOrder.creator_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="采购日期">{dayjs(selectedOrder.order_date).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
              <Descriptions.Item label="预计到货">
                {selectedOrder.expected_date ? dayjs(selectedOrder.expected_date).format('YYYY-MM-DD') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="总金额">¥{selectedOrder.total_amount?.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="总数量">{selectedOrder.total_quantity}</Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{selectedOrder.remark || '-'}</Descriptions.Item>
            </Descriptions>

            <Divider />
            <Table
              dataSource={selectedOrder.items}
              columns={itemColumns}
              rowKey="id"
              size="small"
              pagination={false}
              scroll={{ x: 700 }}
            />
          </div>
        )}
      </Modal>

      {/* 入库弹窗 */}
      <Modal
        title="采购入库"
        open={isReceiveOpen}
        onCancel={() => { setIsReceiveOpen(false); setSelectedOrder(null); receiveForm.resetFields() }}
        onOk={() => receiveForm.submit()}
        confirmLoading={receiveMutation.isPending}
        destroyOnClose
        width={700}
      >
        <Form form={receiveForm} layout="vertical" onFinish={handleReceiveSubmit} style={{ marginTop: 16 }}>
          {selectedOrder?.items.map((item) => {
            const remaining = item.quantity - item.received_quantity
            if (remaining <= 0) return null
            return (
              <Card key={item.id} size="small" style={{ marginBottom: 12 }}>
                <div style={{ marginBottom: 8 }}>
                  <Text strong>{item.sku_code}</Text> - {item.sku_name}
                </div>
                <div style={{ marginBottom: 8, color: '#666' }}>
                  待入库: <Text type="danger">{remaining}</Text> | 已入库: {item.received_quantity} | 采购数量: {item.quantity}
                </div>
                <Space>
                  <Form.Item
                    name={['items', item.id, 'receive_quantity']}
                    label="入库数量"
                    style={{ marginBottom: 0, width: 160 }}
                    rules={[{ required: false }]}
                  >
                    <InputNumber min={0.0001} max={remaining} precision={4} style={{ width: '100%' }} placeholder="0" />
                  </Form.Item>
                  <Form.Item
                    name={['items', item.id, 'remark']}
                    label="备注"
                    style={{ marginBottom: 0, width: 280 }}
                  >
                    <Input placeholder="入库备注" />
                  </Form.Item>
                </Space>
              </Card>
            )
          })}
        </Form>
      </Modal>
    </div>
  )
}
