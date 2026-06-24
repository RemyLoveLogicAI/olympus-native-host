declare module '@shadr/ui' {
  import * as React from 'react';
  export const SHADRGrid: React.FC<any>;
  export const SHADRCell: React.FC<any>;
}

declare module '@impeccable/design' {
  import * as React from 'react';
  export const ImpeccablePanel: React.FC<any>;
}

declare module 'gsap' {
  const gsap: any;
  export default gsap;
}
