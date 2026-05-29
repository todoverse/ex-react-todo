import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layout, Table, Button, Modal, Form, Input, Switch, message, Tag, Space } from 'antd'
import { ArrowLeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import axios from 'axios'
import useAuthStore from '../stores/auth'

const { Header, Content } = Layout

export default function Users() {
  const navigate = useNavigate()
  const { user: currentUser } = useAuthStore()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form] = Form.useForm()

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const { data } = await axios.get('/api/users')
      setUsers(data.users)
    } catch (error) {
      message.error('获取用户列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [])

  const editUser = (record) => {
    setEditingUser(record)
    form.setFieldsValue({
      username: record.username,
      email: record.email,
      is_admin: record.is_admin === 1,
      is_active: record.is_active === 1
    })
    setModalVisible(true)
  }

  const handleSave = async () => {
    try {
      const values = await form.validateFields()
      await axios.put(`/api/users/${editingUser.id}`, values)
      message.success('保存成功')
      setModalVisible(false)
      fetchUsers()
    } catch (error) {
      message.error(error.response?.data?.error || '保存失败')
    }
  }

  const deleteUser = async (id) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除此用户吗？',
      okText: '删除',
      okType: 'danger',
      onOk: async () => {
        try {
          await axios.delete(`/api/users/${id}`)
          message.success('删除成功')
          fetchUsers()
        } catch (error) {
          message.error(error.response?.data?.error || '删除失败')
        }
      }
    })
  }

  const columns = [
    {
      title: '用户',
      key: 'username',
      render: (_, record) => (
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold mr-3">
            {record.username[0].toUpperCase()}
          </div>
          <div>
            <div className="font-medium">{record.username}</div>
            <div className="text-xs text-gray-500">{record.email}</div>
          </div>
        </div>
      )
    },
    {
      title: '角色',
      key: 'role',
      width: 100,
      render: (_, record) => (
        <Tag color={record.is_admin ? 'purple' : 'default'}>
          {record.is_admin ? '管理员' : '用户'}
        </Tag>
      )
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_, record) => (
        <Tag color={record.is_active ? 'green' : 'red'}>
          {record.is_active ? '活跃' : '禁用'}
        </Tag>
      )
    },
    {
      title: '注册时间',
      key: 'created_at',
      width: 150,
      render: (_, record) => new Date(record.created_at).toLocaleDateString('zh-CN')
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => editUser(record)} />
          <Button 
            type="link" 
            danger 
            icon={<DeleteOutlined />} 
            disabled={record.id === currentUser?.id}
            onClick={() => deleteUser(record.id)}
          />
        </Space>
      )
    }
  ]

  return (
    <Layout className="min-h-screen">
      <Header className="!bg-white border-b border-gray-200 px-6 flex items-center">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')} className="mr-4" />
        <h2 className="text-lg font-semibold m-0">用户管理</h2>
      </Header>

      <Content className="p-6 bg-gray-50">
        <div className="bg-white rounded-xl p-6">
          <Table columns={columns} dataSource={users} loading={loading} rowKey="id" />
        </div>
      </Content>

      <Modal
        title="编辑用户"
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="密码" help="留空则不修改">
            <Input.Password />
          </Form.Item>
          <Form.Item name="is_admin" label="管理员" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="is_active" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  )
}
