const AppBackground = ({ url }) => (
  <>
    <div
      className="app-bg"
      style={url ? { backgroundImage: `url("${url}")` } : undefined}
      aria-hidden="true"
    />
    <div className="app-bg-scrim" aria-hidden="true" />
  </>
)

export default AppBackground
