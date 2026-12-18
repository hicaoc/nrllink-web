import { defineStore } from 'pinia'
import { login, logout, getInfo } from '@/api/user'
import { getToken, setToken, removeToken } from '@/utils/auth'
import { resetRouter } from '@/router'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken(),
    id: '',
    name: '',
    phone: '',
    callsign: '',
    dmrid: '',
    mdcid: '',
    status: '',
    expire_time: '',
    package_type: '',
    billing_enabled: false,
    avatar: '',
    introduction: '',
    roles: [],
    routes: [],
  }),
  actions: {
    async login(userInfo) {
      const { username, password } = userInfo
      const response = await login({ username: username.trim(), password })
      const { data } = response
      this.token = data.token
      setToken(data.token)
    },
    async getInfo() {
      const response = await getInfo(this.token)
      const { data } = response
      if (!data) {
        throw new Error('Verification failed, please Login again.')
      }
      const {
        routes,
        roles,
        id,
        name,
        phone,
        callsign,
        dmrid,
        mdcid,
        status,
        expire_time,
        package_type,
        billing_enabled,
        avatar,
        introduction,
      } = data
      if (!roles || roles.length <= 0) {
        throw new Error('getInfo: roles must be a non-null array!')
      }
      this.routes = routes
      this.roles = roles
      this.id = id
      this.name = name
      this.phone = phone
      this.callsign = callsign
      this.dmrid = dmrid
      this.mdcid = mdcid
      this.status = status
      this.expire_time = expire_time
      this.package_type = package_type
      this.billing_enabled = !!billing_enabled
      this.avatar = avatar
      this.introduction = introduction
      return data
    },
    async logout() {
      try {
        await logout(this.token)
      } catch {
        // 即使后端登出请求失败（如 token 已失效或网络异常），仍需清理本地登录态
      } finally {
        this.token = ''
        this.roles = []
        this.routes = []
        this.id = 0
        this.name = ''
        this.phone = ''
        this.callsign = ''
        this.dmrid = ''
        this.mdcid = ''
        this.status = 0
        this.expire_time = ''
        this.package_type = 0
        this.billing_enabled = false
        this.avatar = ''
        this.introduction = ''
        removeToken()
        resetRouter()
      }
    },
    resetToken() {
      this.token = ''
      this.roles = []
      this.routes = []
      removeToken()
    },
    async changeRoles(role) {
      const token = `${role}-token`
      this.token = token
      setToken(token)
      const { roles } = await this.getInfo()
      resetRouter()
      return roles
    },
  },
})
