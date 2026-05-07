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
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons'

const { Title } = Typography

interface Category {
  id: number
  name: string
  code: string
  parent_id: number | null
  level: number
  sort_order: number
  is_active: boolean
  description?: string
  children?: Category[]
}

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [form] = Form.useForm()

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories-tree'],
    queryFn: async () => {
      const res = await api.get('/categories/tree')
      return res.data.data as Category[]
    },
  })

  const flattenTree = (items: Category[] = []): Category[] => {
    const result: Category[] = []
    for (const item of items) {
      result.push(item)
      if (item.children?.length) {
        result.push(...flattenTree(item.children))
      }
    }
    return result
  }

  const flatCategories = flattenTree(categories)

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/categories', data),
    onSuccess: () => {
      message.success('创建成功')
      queryClient.invalidateQueries({ queryKey: ['categories-tree'] })
      setIsModalOpen(false)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '创建失败')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      api.put(`/categories/${id}`, data),
    onSuccess: () => {
      message.success('更新成功')
      queryClient.invalidateQueries({ queryKey: ['categories-tree'] })
      setIsModalOpen(false)
      setEditingCategory(null)
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '更新失败')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['categories-tree'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '删除失败')
    },
  })

  const handleSubmit = (values: any) => {
    const data = {
      ...values,
      parent_id: values.parent_id || null,
    }
    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    form.setFieldsValue({
      name: category.name,
      code: category.code,
      parent_id: category.parent_id || undefined,
      sort_order: category.sort_order,
      description: category.description,
    })
    setIsModalOpen(true)
  }

  const handleAdd = () => {
    setEditingCategory(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const columns = [
    {
      title: '品类名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Category) => (
        <span style={{ paddingLeft: `${(record.level - 1) * 24}px` }}>
          {text}
        </span>
      ),
    },
    {
      title: '编码',
      dataIndex: 'code',
      key: 'code',
    },
    {
      title: '层级',
      dataIndex: 'level',
      key: 'level',
      width: 80,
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
      width: 100,
      render: (isActive: boolean) =>
        isActive ? (
          <Tag color="success">启用</Tag>
        ) : (
          <Tag color="default">禁用</Tag>
        ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: Category) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除品类 "${record.name}" 吗？`}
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
          品类管理
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增品类
        </Button>
      </div>

      <Card>
        <Table
          dataSource={flatCategories}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={false}
          size="middle"
        />
      </Card>

      <Modal
        title={editingCategory ? '编辑品类' : '新增品类'}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false)
          setEditingCategory(null)
          form.resetFields()
        }}
        onOk={() => form.submit()}
        confirmLoading={
          createMutation.isPending || updateMutation.isPending
        }
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            name="name"
            label="品类名称"
            rules={[
              { required: true, message: '请输入品类名称' },
              { max: 100, message: '品类名称最多100个字符' },
              { pattern: /^\S.*$/, message: '品类名称不能为空' },
            ]}
          >
            <Input placeholder="请输入品类名称" />
          </Form.Item>

          <Form.Item
            name="code"
            label="品类编码"
            rules={[
              { required: true, message: '请输入品类编码' },
              { max: 50, message: '编码最多50个字符' },
              { pattern: /^[A-Za-z0-9_-]+$/, message: '编码只能包含字母、数字、下划线和横线' },
            ]}
          >
            <Input placeholder="请输入品类编码" />
          </Form.Item>

          <Form.Item name="parent_id" label="上级品类">
            <Select
              placeholder="请选择上级品类（不选则为顶级）"
              allowClear
              options={flatCategories
                .filter((c) => c.id !== editingCategory?.id)
                .map((c) => ({
                  label: `${'　'.repeat(c.level - 1)}${c.name}`,
                  value: c.id,
                }))}
            />
          </Form.Item>

          <Form.Item
            name="sort_order"
            label="排序"
            rules={[
              { type: 'number', min: 0, max: 9999, message: '排序范围为0-9999' },
            ]}
          >
            <InputNumber style={{ width: '100%' }} min={0} max={9999} />
          </Form.Item>

          <Form.Item
            name="description"
            label="描述"
            rules={[{ max: 500, message: '描述最多500个字符' }]}
          >
            <Input.TextArea rows={3} placeholder="请输入描述" showCount maxLength={500} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
