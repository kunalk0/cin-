import external from 'lucide-static/icons/arrow-up-right.svg?raw';
import arrow from 'lucide-static/icons/arrow-right.svg?raw';
import alert from 'lucide-static/icons/circle-alert.svg?raw';
import info from 'lucide-static/icons/info.svg?raw';
import layers from 'lucide-static/icons/layers.svg?raw';
import upload from 'lucide-static/icons/upload.svg?raw';
import search from 'lucide-static/icons/search.svg?raw';
import sprout from 'lucide-static/icons/sprout.svg?raw';
import mountain from 'lucide-static/icons/mountain.svg?raw';
import factory from 'lucide-static/icons/factory.svg?raw';
import zap from 'lucide-static/icons/zap.svg?raw';
import droplets from 'lucide-static/icons/droplets.svg?raw';
import hardHat from 'lucide-static/icons/hard-hat.svg?raw';
import shoppingCart from 'lucide-static/icons/shopping-cart.svg?raw';
import truck from 'lucide-static/icons/truck.svg?raw';
import utensils from 'lucide-static/icons/utensils.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import copy from 'lucide-static/icons/copy.svg?raw';

const artwork = { external, arrow, alert, info, layers, upload, search, sprout, mountain, factory, zap, droplets, 'hard-hat': hardHat, 'shopping-cart': shoppingCart, truck, utensils, x, copy };
export const icons = Object.fromEntries(
  Object.entries(artwork).map(([name, svg]) => [name, svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/)[1]])
);
