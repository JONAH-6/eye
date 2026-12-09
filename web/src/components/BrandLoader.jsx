import { PLATFORM_NAME } from '../config'

const BrandLoader = ({ label = 'Loading' }) => (
  <div className="brand-loader">
    <div className="brand-loader-name">{PLATFORM_NAME}</div>
    <div className="brand-loader-bar">
      <span />
    </div>
    <p className="brand-loader-label">{label}</p>
  </div>
)

export default BrandLoader
