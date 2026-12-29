import type { ActivityType } from '@shared/types'
import { cn } from '@/lib/utils'

// A small stack of papers, cut from the same colours for every print.
const grape = '#222326'
const plum = '#271947'
const tomato = '#ed3949'
const blush = '#ff97b8'
const marigold = '#ffb827'
const butter = '#ffe68b'
const pine = '#005953'
const leaf = '#16ac73'
const milk = '#fff9ed'
const iris = '#6953df'

const pictures: Record<ActivityType, React.JSX.Element> = {
  'Food Bank': (
    <>
      {/* Loaf, greens and apple tucked into a folded grocery sack. */}
      <g transform="rotate(-24 63 83)">
        <rect x="39" y="8" width="48" height="138" rx="24" fill={marigold} />
        <path fill={butter} d="M39 33Q58 27 68 37Q53 47 39 45ZM39 57Q57 51 68 61Q53 71 39 69Z"/>
      </g>
      <path fill={pine} d="M100 111Q73 73 79 43C83 19 108 23 107 43C113 3 150 1 144 32C139 60 118 94 100 111Z"/>
      <path fill={leaf} d="M98 115C91 80 130 25 163 30C190 34 177 61 154 67C185 66 175 97 144 98Z"/>
      <path fill={pine} d="M95 80C93 60 73 54 63 56Q65 78 95 80Z"/>
      <path fill={tomato} d="M96 78C54 55 45 113 81 132H116C154 93 128 58 96 78Z"/>
      <path fill={grape} d="M22 90H183L164 160Q162 169 151 169H49Q37 169 35 158Z"/>
      <path fill={iris} d="M22 90H143L134 169H49Q37 169 35 158Z"/>
      <path fill={milk} d="M54 110H110C109 148 58 151 54 110Z"/>
    </>
  ),
  Tutoring: (
    <>
      <circle cx="67" cy="54" r="41" fill={marigold}/>
      <g transform="rotate(32 135 63)">
        <rect x="119" y="3" width="32" height="102" rx="10" fill={tomato}/>
        <path fill={blush} d="M119 22H151V35H119Z"/>
        <path fill={grape} d="M119 35H151V109H119Z"/>
        <path fill={iris} d="M119 35H132V109H119Z"/>
      </g>
      <path fill={grape} d="M6 74L100 93L194 74V150Q194 157 185 157Q126 153 100 172Q76 155 15 157Q6 157 6 149Z"/>
      <path fill={iris} d="M6 74L100 93V172Q76 155 15 157Q6 157 6 149Z"/>
      <path fill={milk} d="M17 52Q69 46 100 78Q131 46 183 52V138Q134 133 100 160Q66 133 17 138Z"/>
      <path fill={butter} d="M17 52Q69 46 100 78V160Q66 133 17 138Z"/>
      <path fill={tomato} d="M133 57Q145 52 155 52V108L144 99L133 112Z"/>
    </>
  ),
  Environmental: (
    <>
      <circle cx="143" cy="64" r="51" fill={marigold}/>
      <path fill={pine} d="M102 151Q113 103 90 80L80 89L89 149Z"/>
      <path fill={leaf} d="M101 108C42 119 17 84 13 29C77 26 104 51 101 108Z"/>
      <path fill={pine} d="M13 29Q70 54 101 108C42 119 17 84 13 29Z"/>
      <path fill={leaf} d="M101 127Q106 67 181 66Q176 133 101 127Z"/>
      <path fill={pine} d="M101 127Q148 111 181 66Q176 133 101 127Z"/>
      <path fill={grape} d="M10 166Q79 90 191 166Z"/>
      <path fill={iris} d="M10 166Q62 110 128 138L81 166Z"/>
    </>
  ),
  'Animal Care': (
    <g transform="rotate(-8 100 90)">
      <path fill={grape} d="M69 36Q27 1 12 49C-6 113 30 125 53 94ZM125 34Q165 2 186 47C211 103 174 124 148 93Z"/>
      <path fill={milk} d="M100 21C38 21 29 68 30 105C32 144 60 158 100 158C147 158 175 139 171 96C165 49 151 21 100 21Z"/>
      <path fill={marigold} d="M102 21C161 21 173 72 170 104C154 119 126 110 114 92C99 71 115 53 102 21Z"/>
      <ellipse fill={plum} cx="66" cy="79" rx="8" ry="11"/>
      <ellipse fill={plum} cx="137" cy="79" rx="8" ry="11"/>
      <rect x="88" y="122" width="27" height="49" rx="14" fill={tomato}/>
      <path fill={butter} d="M101 99C47 75 47 157 101 135C154 157 154 75 101 99Z"/>
      <path fill={plum} d="M84 104C84 93 119 93 119 104Q116 122 101 122Q87 122 84 104Z"/>
    </g>
  ),
  'Senior Care': (
    <>
      {/* A pair of teacups, with the two plumes meeting in a heart. */}
      <path fill={tomato} d="M92 58C81 48 56 35 62 18C68 2 90 9 92 23C102 1 127 8 123 27Q121 39 92 58Z"/>
      <path fill={iris} fillRule="evenodd" d="M133 60H170C206 60 201 117 152 114H133ZM149 75H167C184 75 181 100 149 98Z"/>
      <path fill={grape} d="M64 54H166Q166 135 115 135Q64 135 64 54Z"/>
      <path fill={iris} d="M64 54H116V135Q64 135 64 54Z"/>
      <path fill={tomato} fillRule="evenodd" d="M58 91H32C-6 91 -3 149 53 149H69ZM53 106H32C12 106 22 137 53 133Z"/>
      <path fill={marigold} d="M36 85H145Q143 160 91 160Q37 160 36 85Z"/>
      <path fill={butter} d="M36 85H91V160Q37 160 36 85Z"/>
      <path fill={tomato} d="M17 153H166Q162 170 132 170H48Q22 170 17 153Z"/>
    </>
  ),
  Fundraising: (
    <>
      <path fill={iris} d="M18 92L49 58H151L182 92Z"/>
      <rect x="46" y="73" width="108" height="10" rx="5" fill={plum}/>
      <g transform="rotate(15 100 46)">
        <circle cx="100" cy="46" r="41" fill={marigold}/>
        <circle cx="96" cy="45" r="34" fill={butter}/>
        <path fill={tomato} d="M96 64C51 39 87 19 96 37C107 17 140 41 96 64Z"/>
      </g>
      <path fill={iris} d="M44 83H155V92H44Z"/>
      <path fill={grape} d="M18 92H182V152Q182 168 166 168H34Q18 168 18 152Z"/>
      <path fill={pine} d="M18 92H133V168H34Q18 168 18 152Z"/>
      <path fill={leaf} d="M18 92H133Q108 133 18 143Z"/>
    </>
  ),
  'Event Support': (
    <g transform="rotate(-16 100 90)">
      <path fill={grape} d="M47 96H76L81 158C82 175 56 177 55 161Z"/>
      <rect x="6" y="59" width="70" height="52" rx="23" fill={grape}/>
      <path fill={tomato} d="M44 55Q98 55 133 15V154Q98 115 44 115Z"/>
      <path fill={blush} d="M44 55Q98 55 133 15V84H44Z"/>
      <rect x="30" y="54" width="29" height="62" rx="8" fill={marigold}/>
      <ellipse fill={milk} cx="132" cy="85" rx="25" ry="70"/>
      <ellipse fill={grape} cx="135" cy="85" rx="15" ry="53"/>
      <path fill={tomato} d="M120 66C146 67 146 103 120 104Q118 85 120 66Z"/>
      <path fill={iris} d="M165 62L179 25Q193 24 193 38ZM169 85L198 77V94ZM165 108L193 126Q193 140 179 140Z"/>
    </g>
  ),
  Health: (
    <>
      <path fill={tomato} d="M100 169Q69 150 53 135C-52 44 61 -25 100 43C128 -2 191 10 191 64C191 112 123 156 100 169Z"/>
      <path fill={blush} d="M100 43Q124 80 79 122Q65 134 53 135C-52 44 61 -25 100 43Z"/>
      <path fill={grape} d="M100 169Q69 150 53 135Q132 142 191 64C191 112 123 156 100 169Z"/>
      <rect fill={milk} x="85" y="47" width="30" height="86" rx="6"/>
      <rect fill={milk} x="57" y="75" width="86" height="30" rx="6"/>
    </>
  )
}

export function Cutout({ type, className, shared }: {
  type: ActivityType
  className?: string
  shared?: number
}): React.JSX.Element {
  return (
    <span
      aria-hidden
      className={cn('f-cutout block w-32 shrink-0', className)}
      style={shared === undefined ? undefined : { viewTransitionName: 'print-' + shared, viewTransitionClass: 'shared' } as React.CSSProperties}
    >
      <svg viewBox="0 0 200 180" className="block w-full">{pictures[type]}</svg>
    </span>
  )
}
