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
  Select,
  InputNumber,
  Space,
  Tag,
  Typography,
  message,
  Popconfirm,
  Row,
  Col,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
} from '@ant-design/icons'

const { Title } = Typography

interface Dealer {
  id: number
  name: string
  code: string
  contact_name: string | null
  phone: string | null
  email: string | null
  address: string | null
  cooperation_status: string
  credit_limit: number | null
  remark: string | null
  created_at: string
  updated_at: string
}

const statusMap: Record<string, { label: string; color: string }> = {
  active: { label: '合作中', color: 'success' },
  suspended: { label: '暂停', color: 'warning' },
  terminated: { label: '终止', color: 'error' },
}

export function DealersPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingDealer, setEditingDealer] = useState<Dealer | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [form] = Form.useForm()

  const { data: dealers, isLoading } = useQuery({
    queryKey: ['dealers', searchKeyword, statusFilter],
    queryFn: async () => {
      const res = await api.get('/dealers', {
        params: {
          keyword: searchKeyword || undefined,
          cooperation_status: statusFilter,
        },
      })
      return res.data.data as Dealer[]
    },
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/dealers', data),
    onSuccess: () => {
      message.success('创建成功')
      queryClient.invalidateQueries({ queryKey: ['dealers'] })
      setIsModalOpen(false)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '创建失败')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      api.put(`/dealers/${id}`, data),
    onSuccess: () => {
      message.success('更新成功')
      queryClient.invalidateQueries({ queryKey: ['dealers'] })
      setIsModalOpen(false)
      setEditingDealer(null)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '更新失败')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/dealers/${id}`),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['dealers'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '删除失败')
    },
  })

  const handleSubmit = (values: any) => {
    const data = {
      ...values,
      credit_limit: values.credit_limit ?? null,
    }
    if (editingDealer) {
      updateMutation.mutate({ id: editingDealer.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (dealer: Dealer) => {
    setEditingDealer(dealer)
    form.setFieldsValue({
      name: dealer.name,
      code: dealer.code,
      contact_name: dealer.contact_name,
      phone: dealer.phone,
      email: dealer.email,
      address: dealer.address,
      cooperation_status: dealer.cooperation_status,
      credit_limit: dealer.credit_limit,
      remark: dealer.remark,
    })
    setIsModalOpen(true)
  }

  const handleAdd = () => {
    setEditingDealer(null)
    form.resetFields()
    form.setFieldsValue({ cooperation_status: 'active' })
    setIsModalOpen(true)
  }

  const columns = [
    {
      title: '编码',
      dataIndex: 'code',
      key: 'code',
      width: 100,
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '联系人',
      dataIndex: 'contact_name',
      key: 'contact_name',
      width: 100,
      render: (v: string | null) => v || '-',
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 120,
      render: (v: string | null) => v || '-',
    },
    {
      title: '信用额度',
      dataIndex: 'credit_limit',
      key: 'credit_limit',
      width: 120,
      render: (v: number | null) => (v !== null ? `¥${v}` : '-'),
    },
    {
      title: '合作状态',
      dataIndex: 'cooperation_status',
      key: 'cooperation_status',
      width: 100,
      render: (status: string) => {
        const s = statusMap[status] || { label: status, color: 'default' }
        return <Tag color={s.color}>{s.label}</Tag>
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: Dealer) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除经销商 "${record.name}" 吗？`}
            onConfirm={() => deleteMutation.mutate(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 24,
        }}
      >
        <Title level={4} style={{ margin: 0 }}>
          经销商管理
        </Title>
        <Space>
          <Input
            placeholder="搜索名称或编码"
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={() => queryClient.invalidateQueries({ queryKey: ['dealers'] })}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="状态筛选"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            allowClear
            style={{ width: 120 }}
            options={[
              { label: '合作中', value: 'active' },
              { label: '暂停', value: 'suspended' },
              { label: '终止', value: 'terminated' },
            ]}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增经销商
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          dataSource={dealers}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          size="middle"
          scroll={{ x: 900 }}
        />
      </Card>

      <Modal
        title={editingDealer ? '编辑经销商' : '新增经销商'}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false)
          setEditingDealer(null)
          form.resetFields()
        }}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        destroyOnClose
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="code"
                label="编码"
                rules={[
                  { required: true, message: '请输入编码' },
                  { max: 50, message: '编码最多50个字符' },
                  { pattern: /^[A-Za-z0-9_-]+$/, message: '编码只能包含字母、数字、下划线和横线' },
                ]}
              >
                <Input placeholder="请输入编码" disabled={!!editingDealer} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="name"
                label="名称"
                rules={[
                  { required: true, message: '请输入名称' },
                  { max: 200, message: '名称最多200个字符' },
                ]}
              >
                <Input placeholder="请输入名称" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="contact_name" label="联系人" rules={[{ max: 50, message: '最多50个字符' }]}>
                <Input placeholder="请输入联系人" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="电话"
                rules={[
                  { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' },
                ]}
              >
                <Input placeholder="请输入手机号" maxLength={11} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="email"
                label="邮箱"
                rules={[
                  { type: 'email', message: '邮箱格式不正确' },
                  { max: 100, message: '最多100个字符' },
                ]}
              >
                <Input placeholder="请输入邮箱" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="cooperation_status" label="合作状态">
                <Select
                  options={[
                    { label: '合作中', value: 'active' },
                    { label: '暂停', value: 'suspended' },
                    { label: '终止', value: 'terminated' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="address" label="地址" rules={[{ max: 500, message: '最多500个字符' }]}>
            <Input placeholder="请输入地址" />
          </Form.Item>

          <Form.Item name="credit_limit" label="信用额度">
            <InputNumber style={{ width: '100%' }} min={0} precision={4} placeholder="请输入信用额度" />
          </Form.Item>

          <Form.Item name="remark" label="备注" rules={[{ max: 1000, message: '最多1000个字符' }]}>
            <Input.TextArea rows={3} placeholder="请输入备注" showCount maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
