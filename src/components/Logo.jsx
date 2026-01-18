import { Link } from 'react-router-dom'

function Logo({ className = '', linkTo = '/', onClick, variant = 'light' }) {
  const logoContent = (
    <div className={`flex items-center ${className}`}>
      <img 
        src="/logo.png" 
        alt="Xatna Markazi logo" 
        className="h-8 sm:h-10 md:h-12 lg:h-14 xl:h-16 w-auto object-contain"
      />
    </div>
  )

  if (linkTo) {
    return (
      <Link 
        to={linkTo} 
        className="hover:opacity-80 transition-opacity"
        onClick={onClick}
        aria-label="Xatna Markazi home"
      >
        {logoContent}
      </Link>
    )
  }

  return logoContent
}

export default Logo
