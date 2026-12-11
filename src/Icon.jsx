/* Icônes Hugeicons (jeu professionnel, trait régulier), sans cadre ni fond. */
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon, Alert02Icon, ArrowDown01Icon, ArrowLeft01Icon, ArrowLeft02Icon, ArrowRight01Icon, ArrowRight02Icon,
  BubbleChatIcon, Call02Icon, Cancel01Icon, Clock01Icon, Delete02Icon, DeliveryTruck01Icon, DropletIcon, GiftIcon,
  Home01Icon, InstagramIcon, Leaf01Icon, Location01Icon, Mail01Icon, Menu02Icon, MinusSignIcon, Money03Icon,
  Facebook02Icon, PackageIcon, Search01Icon, SecurityCheckIcon, ShoppingBag02Icon, SparklesIcon, Store01Icon, Tick02Icon, TiktokIcon,
  WhatsappIcon
} from '@hugeicons/core-free-icons';

const MAP = {
  menu: Menu02Icon,
  close: Cancel01Icon,
  search: Search01Icon,
  bag: ShoppingBag02Icon,
  arrow: ArrowRight02Icon,
  arrowLeft: ArrowLeft02Icon,
  chevron: ArrowRight01Icon,
  chevronLeft: ArrowLeft01Icon,
  chevronDown: ArrowDown01Icon,
  plus: Add01Icon,
  minus: MinusSignIcon,
  trash: Delete02Icon,
  check: Tick02Icon,
  truck: DeliveryTruck01Icon,
  cash: Money03Icon,
  shield: SecurityCheckIcon,
  chat: BubbleChatIcon,
  whatsapp: WhatsappIcon,
  instagram: InstagramIcon,
  tiktok: TiktokIcon,
  facebook: Facebook02Icon,
  phone: Call02Icon,
  mail: Mail01Icon,
  pin: Location01Icon,
  clock: Clock01Icon,
  drop: DropletIcon,
  leaf: Leaf01Icon,
  sparkle: SparklesIcon,
  box: PackageIcon,
  store: Store01Icon,
  home: Home01Icon,
  alert: Alert02Icon,
  gift: GiftIcon
};

const DIR = new Set(['arrow', 'arrowLeft', 'chevron', 'chevronLeft']);
export default function Icon({ name, size = 20, stroke = 1.5, className = '', title }) {
  return (
    <HugeiconsIcon
      icon={MAP[name]}
      size={size}
      strokeWidth={stroke}
      color="currentColor"
      className={'icon ' + (DIR.has(name) ? 'icon--dir ' : '') + className}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    />
  );
}
