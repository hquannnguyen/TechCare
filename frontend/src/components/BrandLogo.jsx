import { Link } from 'react-router-dom';
export default function BrandLogo({ className = '', to = '/' }) {
  return <Link to={to} className={`brand-logo ${className}`} aria-label="TechCare — Trang chủ">
    <span className="brand-logo-frame"><img src="/brand/techcare-logo.png" alt="TechCare" width="2752" height="1536" decoding="async" /></span>
  </Link>;
}
