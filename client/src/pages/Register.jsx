import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, message, Card } from 'antd'
import { UserOutlined, LockOutlined, MailOutlined, BookOutlined } from '@ant-design/icons'
import useAuthStore from '../stores/auth'

export default function Register() {
  const navigate = useNavigate()
  const { register } = useAuthStore()
  const [loading, setLoading] = useState(false)

  const onFinish = async (values) => {
    setLoading(true)
    try {
      await register(values.username, values.email, values.password)
      message.success('注册成功')
      navigate('/')
    } catch (error) {
      message.error(error.response?.data?.error || '注册失败')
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
          <h1 className="text-2xl font-bold text-gray-800">创建账户</h1>
          <p className="text-gray-500">开始记录您的笔记</p>
        </div>

        <Form onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined className="text-gray-400" />} placeholder="用户名" />
          </Form.Item>

          <Form.Item name="email" rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}>
            <Input prefix={<MailOutlined className="text-gray-400" />} placeholder="邮箱" />
          </Form.Item>

          <Form.Item name="password" rules={[{ required: true, min: 6, message: '密码至少6位' }]}>
            <Input.Password prefix={<LockOutlined className="text-gray-400" />} placeholder="密码" />
          </Form.Item>

          <Form.Item name="confirm" dependencies={['password']} rules={[
            { required: true, message: '请确认密码' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) return Promise.resolve()
                return Promise.reject(new Error('两次密码不一致'))
              },
            }),
          ]}>
            <Input.Password prefix={<LockOutlined className="text-gray-400" />} placeholder="确认密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block className="h-12">
              注册
            </Button>
          </Form.Item>
        </Form>

        <div className="text-center">
          <span className="text-gray-500">已有账户？</span>
          <Link to="/login" className="text-blue-500 hover:underline ml-1">立即登录</Link>
        </div>
      </Card>
    </div>
  )
}
