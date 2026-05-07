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
  Space,
  Tag,
  Typography,
  message,
  Popconfirm,
  Switch,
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

interface Specification {
  id: number
  name: string
  code: string
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export function SpecificationsPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSpec, setEditingSpec] = useState<Specification | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [form] = Form.useForm()

  const { data: specs, isLoading } = useQuery({
    queryKey: ['specifications', searchKeyword],
    queryFn: async () => {
      const res = await api.get('/specifications', {
        params: { keyword: searchKeyword || undefined },
      })
      return res.data.data as Specification[]
    },
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/specifications', data),
    onSuccess: () => {
      message.success('创建成功')
      queryClient.invalidateQueries({ queryKey: ['specifications'] })
      setIsModalOpen(false)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '创建失败')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      api.put(`/specifications/${id}`, data),
    onSuccess: () => {
      message.success('更新成功')
      queryClient.invalidateQueries({ queryKey: ['specifications'] })
      setIsModalOpen(false)
      setEditingSpec(null)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '更新失败')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/specifications/${id}`),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['specifications'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '删除失败')
    },
  })

  const handleSubmit = (values: any) => {
    if (editingSpec) {
      updateMutation.mutate({ id: editingSpec.id, data: values })
    } else {
      createMutation.mutate(values)
    }
  }

  const handleEdit = (spec: Specification) => {
    setEditingSpec(spec)
    form.setFieldsValue({
      name: spec.name,
      code: spec.code,
      sort_order: spec.sort_order,
      is_active: spec.is_active,
    })
    setIsModalOpen(true)
  }

  const handleAdd = () => {
    setEditingSpec(null)
    form.resetFields()
    form.setFieldsValue({ sort_order: 0, is_active: true })
    setIsModalOpen(true)
  }

  const columns = [
    {
      title: '规格编码',
      dataIndex: 'code',
      key: 'code',
      width: 120,
    },
    {
      title: '规格名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      key: 'sort_order',
      width: 80,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 80,
      render: (isActive: boolean) =>
        isActive ? <Tag color="success">启用</Tag> : <Tag color="default">禁用</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: Specification) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除规格 "${record.name}" 吗？`}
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
          规格管理
        </Title>
        <Space>
          <Input
            placeholder="搜索规格名称或编码"
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={() => queryClient.invalidateQueries({ queryKey: ['specifications'] })}
            style={{ width: 240 }}
            allowClear
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增规格
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          dataSource={specs}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          size="middle"
          scroll={{ x: 700 }}
        />
      </Card>

      <Modal
        title={editingSpec ? '编辑规格' : '新增规格'}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false)
          setEditingSpec(null)
          form.resetFields()
        }}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        destroyOnClose
        width={520}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="code"
                label="规格编码"
                rules={[{ required: true, message: '请输入规格编码' }]}
              >
                <Input placeholder="请输入规格编码" disabled={!!editingSpec} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="name"
                label="规格名称"
                rules={[{ required: true, message: '请输入规格名称' }]}
              >
                <Input placeholder="如：颜色、尺寸" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="sort_order" label="排序">
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="is_active" label="状态" valuePropName="checked">
                <Switch checkedChildren="启用" unCheckedChildren="禁用" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}
