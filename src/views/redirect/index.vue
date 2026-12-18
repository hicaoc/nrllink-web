<script>
export default {
  beforeCreate() {
    const { params, query } = this.$route
    const raw = params.pathMatch ?? params.path ?? ''
    const targetPath = Array.isArray(raw) ? raw.join('/') : String(raw)
    this.$router.replace({ path: '/' + targetPath.replace(/^\/+/, ''), query })
  },
  render() {
    return null
  },
}
</script>
