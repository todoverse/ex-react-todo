import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, message, Card } from 'antd'
import { UserOutlined, LockOutlined, BookOutlined } from '@ant-design/icons'
import useAuthStore from '../stores/auth'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const onFinish = async (values) => {
    setLoading(true)
    try {
      await login(values.username, values.password)
      message.success('登录成功')
      navigate('/')
    } catch (error) {
      message.error(error.response?.data?.error || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl rounded-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 mb-4">
            <BookOutlined className="text-3xl text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Note App</h1>
          <p className="text-gray-500">登录您的账户</p>
        </div>

        <Form onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined className="text-gray-400" />} placeholder="用户名" />
          </Form.Item>

          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined className="text-gray-400" />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block className="h-12">
              登录
            </Button>
          </Form.Item>
        </Form>

        <div className="text-center">
          <span className="text-gray-500">还没有账户？</span>
          <Link to="/register" className="text-blue-500 hover:underline ml-1">立即注册</Link>
        </div>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg text-center text-sm text-gray-500">
          测试账户：testuser / test123<br />
          管理员：admin / admin123
        </div>
      </Card>
    </div>
  )
}
