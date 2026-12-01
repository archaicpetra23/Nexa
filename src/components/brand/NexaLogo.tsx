import Image from 'next/image'
import { cn } from '@/lib/utils'

interface NexaLogoProps {
  className?: string
  showWordmark?: boolean
}

export function NexaLogo({ className, showWordmark = true }: NexaLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-primary', className)}>
      <Image
        src="/nexa-logo.svg"
        alt=""
        width={34}
        height={34}
        className="h-[34px] w-[34px] rounded-md bg-white"
        priority
      />
      {showWordmark ? <strong className="text-xl font-semibold tracking-tight">Nexa</strong> : null}
    </span>
  )
}
