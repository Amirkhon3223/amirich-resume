import type { StorefrontInterface } from '../interfaces/scene/storefront.interfaces';

export const Storefronts: Readonly<Record<string, StorefrontInterface>> = {
  school: {
    city: 'newYork',
    cell: [-2, 3],
    sign: ['New York Institute', 'of English and Business'],
    awning: '248 West 35th Street',
    colors: { wall: '#4c4a4b', sign: '#219a98', text: '#ffffff', awning: '#1d8c8a', stripe: '#ffcd05' },
    interior: 'classroom',
    view: { aim: [0, 4.4, 1], range: 18.5, yaw: 0.24 },
  },
  movers: {
    city: 'toronto',
    cell: [-3, -6],
    sign: ['Meridian', 'Moving Services'],
    awning: '195 Commerce St, Concord',
    colors: { wall: '#3d434b', sign: '#f5f7fa', text: '#06254f', awning: '#0a2f63', stripe: '#c40d23' },
    interior: 'storage',
    view: { aim: [0.7, 3.2, 3], range: 19.5, yaw: -0.36 },
  },
};
