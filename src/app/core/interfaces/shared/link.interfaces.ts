import type { IconNameType } from './icon/icon.type';

export interface NavLinkInterface {
  readonly label: string;
  readonly href: string;
}

export interface SocialLinkInterface extends NavLinkInterface {
  readonly icon: IconNameType;
}
