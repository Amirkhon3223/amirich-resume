import type { StorefrontInterface } from '../interfaces/scene/storefront.interfaces';

export const Storefronts: Readonly<Record<string, StorefrontInterface>> = {
  carriage: {
    city: 'newYork',
    cell: [0, -1],
    sign: ['6th Avenue', 'Horse Carriage'],
    awning: '1428 6th Avenue',
    colors: { wall: '#4a3d35', sign: '#16211b', text: '#f4e3b8', awning: '#1f4a35', stripe: '#e9e4d6' },
    prop: 'carriage',
  },
  school: {
    city: 'newYork',
    cell: [-2, 3],
    sign: ['New York Institute', 'of English and Business'],
    awning: '248 West 35th Street',
    colors: { wall: '#4c4a4b', sign: '#219a98', text: '#ffffff', awning: '#1d8c8a', stripe: '#ffcd05' },
    prop: 'trees',
  },
  movers: {
    city: 'toronto',
    cell: [-3, -6],
    sign: ['Meridian', 'Moving Services'],
    awning: '195 Commerce St, Concord',
    colors: { wall: '#3d434b', sign: '#f5f7fa', text: '#06254f', awning: '#0a2f63', stripe: '#c40d23' },
    prop: 'truck',
  },
};
