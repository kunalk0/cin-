const sectionIcons = {
  A: 'sprout', B: 'mountain', C: 'factory', D: 'zap', E: 'droplets',
  F: 'hard-hat', G: 'shopping-cart', H: 'truck', I: 'utensils',
};

export const levels = ['Section','Division','Group','Class','Subclass'];
export const iconFor = code => sectionIcons[code] || 'layers';
