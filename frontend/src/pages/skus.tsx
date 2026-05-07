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
  Switch,
  Row,
  Col,
  Upload,
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import type { UploadFile, UploadProps } from 'antd'

const { Title } = Typography

interface Category {
  id: number
  name: string
}

interface SpecificationDef {
  id: number
  name: string
  code: string
  is_active: boolean
}

interface SpecItem {
  specId: number
  specName: string
  value: string
}

interface SKU {
  id: number
  spu_name: string
  sku_code: string
  barcode: string | null
  category_id: number
  spec_json: Record<string, any> | null
  unit: string
  cost_price: number
  sale_price: number
  weight_kg: number | null
  description: string | null
  images: string[] | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export function SkusPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingSku, setEditingSku] = useState<SKU | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [specList, setSpecList] = useState<SpecItem[]>([])
  const [form] = Form.useForm()

  const { data: skus, isLoading } = useQuery({
    queryKey: ['skus', searchKeyword],
    queryFn: async () => {
      const res = await api.get('/skus', {
        params: { keyword: searchKeyword || undefined },
      })
      return res.data.data as SKU[]
    },
  })

  const { data: categories } = useQuery({
    queryKey: ['categories-flat'],
    queryFn: async () => {
      const res = await api.get('/categories')
      return res.data.data as Category[]
    },
  })

  const { data: specifications } = useQuery({
    queryKey: ['specifications-active'],
    queryFn: async () => {
      const res = await api.get('/specifications', { params: { is_active: true } })
      return res.data.data as SpecificationDef[]
    },
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/skus', data),
    onSuccess: () => {
      message.success('创建成功')
      queryClient.invalidateQueries({ queryKey: ['skus'] })
      setIsModalOpen(false)
      setFileList([])
      setSpecList([])
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '创建失败')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      api.put(`/skus/${id}`, data),
    onSuccess: () => {
      message.success('更新成功')
      queryClient.invalidateQueries({ queryKey: ['skus'] })
      setIsModalOpen(false)
      setEditingSku(null)
      setFileList([])
      setSpecList([])
      form.resetFields()
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '更新失败')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/skus/${id}`),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['skus'] })
    },
    onError: (err: any) => {
      message.error(err.response?.data?.message || '删除失败')
    },
  })

  const handleSubmit = (values: any) => {
    const specJson: Record<string, string> = {}
    specList.forEach((item) => {
      if (item.value.trim()) {
        specJson[item.specName] = item.value.trim()
      }
    })

    const data = {
      ...values,
      spec_json: Object.keys(specJson).length > 0 ? specJson : null,
      images: fileList.length > 0
        ? fileList
            .filter((f) => f.status === 'done' && f.url)
            .map((f) => f.url!)
        : null,
    }
    if (editingSku) {
      updateMutation.mutate({ id: editingSku.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const handleEdit = (sku: SKU) => {
    setEditingSku(sku)
    form.setFieldsValue({
      spu_name: sku.spu_name,
      sku_code: sku.sku_code,
      barcode: sku.barcode,
      category_id: sku.category_id,
      unit: sku.unit,
      cost_price: sku.cost_price,
      sale_price: sku.sale_price,
      weight_kg: sku.weight_kg,
      description: sku.description,
      is_active: sku.is_active,
    })

    const specs: SpecItem[] = []
    if (sku.spec_json && specifications) {
      Object.entries(sku.spec_json).forEach(([name, value]) => {
        const def = specifications.find((s) => s.name === name)
        specs.push({
          specId: def?.id ?? 0,
          specName: name,
          value: String(value),
        })
      })
    }
    setSpecList(specs)

    setFileList(
      (sku.images || []).map((url, i) => ({
        uid: `-${i}`,
        name: `image-${i}`,
        status: 'done' as const,
        url,
      })),
    )
    setIsModalOpen(true)
  }

  const handleAdd = () => {
    setEditingSku(null)
    form.resetFields()
    setFileList([])
    setSpecList([])
    form.setFieldsValue({ unit: '件', cost_price: 0, sale_price: 0, is_active: true })
    setIsModalOpen(true)
  }

  const handleUpload: UploadProps['customRequest'] = async ({ file, onSuccess, onError }) => {
    const formData = new FormData()
    formData.append('file', file)
    try {
      const res = await api.post('/skus/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const url = res.data.data.url as string
      ;(file as any).url = url
      ;(file as any).thumbUrl = url
      onSuccess?.(res.data.data)
    } catch (err: any) {
      onError?.(err)
    }
  }

  const handleUploadChange: UploadProps['onChange'] = ({ fileList: newFileList }) => {
    setFileList(newFileList)
  }

  const uploadButton = (
    <div>
      <UploadOutlined />
      <div style={{ marginTop: 8 }}>上传图片</div>
    </div>
  )

  const usedSpecIds = new Set(specList.map((s) => s.specId))
  const availableSpecs = specifications?.filter((s) => !usedSpecIds.has(s.id)) ?? []

  const handleAddSpec = (specId: number) => {
    const spec = specifications?.find((s) => s.id === specId)
    if (spec) {
      setSpecList([...specList, { specId: spec.id, specName: spec.name, value: '' }])
    }
  }

  const handleRemoveSpec = (index: number) => {
    setSpecList(specList.filter((_, i) => i !== index))
  }

  const handleSpecValueChange = (index: number, value: string) => {
    const next = [...specList]
    next[index] = { ...next[index], value }
    setSpecList(next)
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
      dataIndex: 'spu_name',
      key: 'spu_name',
    },
    {
      title: '图片',
      dataIndex: 'images',
      key: 'images',
      width: 80,
      render: (images: string[] | null) =>
        images && images.length > 0 ? (
          <img
            src={images[0]}
            alt="sku"
            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4, cursor: 'pointer' }}
            onClick={() => window.open(images[0], '_blank')}
          />
        ) : (
          <span style={{ color: '#999' }}>-</span>
        ),
    },
    {
      title: '品类',
      dataIndex: 'category_id',
      key: 'category_id',
      render: (cid: number) =>
        categories?.find((c) => c.id === cid)?.name || cid,
    },
    {
      title: '单位',
      dataIndex: 'unit',
      key: 'unit',
      width: 80,
    },
    {
      title: '成本价',
      dataIndex: 'cost_price',
      key: 'cost_price',
      width: 100,
      render: (v: number) => `¥${v}`,
    },
    {
      title: '销售价',
      dataIndex: 'sale_price',
      key: 'sale_price',
      width: 100,
      render: (v: number) => `¥${v}`,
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
      render: (_: any, record: SKU) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除 SKU "${record.spu_name}" 吗？`}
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
          SKU 管理
        </Title>
        <Space>
          <Input
            placeholder="搜索 SKU 编码或名称"
            prefix={<SearchOutlined />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={() => queryClient.invalidateQueries({ queryKey: ['skus'] })}
            style={{ width: 240 }}
            allowClear
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增 SKU
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          dataSource={skus}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 20 }}
          size="middle"
          scroll={{ x: 900 }}
        />
      </Card>

      <Modal
        title={editingSku ? '编辑 SKU' : '新增 SKU'}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false)
          setEditingSku(null)
          setFileList([])
          setSpecList([])
          form.resetFields()
        }}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        destroyOnClose
        width={720}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="sku_code"
                label="SKU 编码"
                rules={[
                  { required: true, message: '请输入 SKU 编码' },
                  { max: 100, message: '最多100个字符' },
                  { pattern: /^[A-Za-z0-9_-]+$/, message: '只能包含字母、数字、下划线和横线' },
                ]}
              >
                <Input placeholder="请输入 SKU 编码" disabled={!!editingSku} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="spu_name"
                label="商品名称"
                rules={[
                  { required: true, message: '请输入商品名称' },
                  { max: 200, message: '最多200个字符' },
                ]}
              >
                <Input placeholder="请输入商品名称" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="barcode"
                label="条形码"
                rules={[
                  { pattern: /^\d+$/, message: '条形码只能包含数字' },
                  { max: 100, message: '最多100个字符' },
                ]}
              >
                <Input placeholder="请输入条形码" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="category_id"
                label="品类"
                rules={[{ required: true, message: '请选择品类' }]}
              >
                <Select
                  placeholder="请选择品类"
                  options={categories?.map((c) => ({ label: c.name, value: c.id }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="unit" label="单位" rules={[{ max: 20, message: '最多20个字符' }]}>
                <Input placeholder="件" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="cost_price" label="成本价">
                <InputNumber style={{ width: '100%' }} min={0} precision={4} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="sale_price"
                label="销售价"
                rules={[
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (value === undefined || value === null) return Promise.resolve()
                      const cost = getFieldValue('cost_price') || 0
                      if (value < cost) {
                        return Promise.reject(new Error('销售价不能低于成本价'))
                      }
                      return Promise.resolve()
                    },
                  }),
                ]}
              >
                <InputNumber style={{ width: '100%' }} min={0} precision={4} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="weight_kg" label="重量(kg)">
                <InputNumber style={{ width: '100%' }} min={0} precision={3} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="is_active" label="状态" valuePropName="checked">
                <Switch checkedChildren="启用" unCheckedChildren="禁用" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="规格">
            <div style={{ border: '1px solid #d9d9d9', borderRadius: 8, padding: 12 }}>
              {specList.map((item, index) => (
                <Row key={item.specId} gutter={8} style={{ marginBottom: 8 }} align="middle">
                  <Col span={6}>
                    <Tag color="blue" style={{ width: '100%', textAlign: 'center' }}>{item.specName}</Tag>
                  </Col>
                  <Col span={14}>
                    <Input
                      placeholder={`请输入${item.specName}`}
                      value={item.value}
                      onChange={(e) => handleSpecValueChange(index, e.target.value)}
                    />
                  </Col>
                  <Col span={4}>
                    <Button type="link" danger onClick={() => handleRemoveSpec(index)}>
                      删除
                    </Button>
                  </Col>
                </Row>
              ))}
              {availableSpecs.length > 0 && (
                <Select
                  placeholder="+ 添加规格"
                  style={{ width: 200 }}
                  onChange={handleAddSpec}
                  value={undefined}
                  options={availableSpecs.map((s) => ({ label: s.name, value: s.id }))}
                />
              )}
              {specList.length === 0 && availableSpecs.length === 0 && (
                <span style={{ color: '#999' }}>暂无可用规格，请先前往规格管理添加</span>
              )}
            </div>
          </Form.Item>

          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="请输入描述" />
          </Form.Item>

          <Form.Item label="商品图片">
            <Upload
              listType="picture-card"
              fileList={fileList}
              customRequest={handleUpload}
              onChange={handleUploadChange}
              onRemove={() => true}
            >
              {fileList.length >= 8 ? null : uploadButton}
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
