import { useState } from 'react';
import GarmentDrawing from './GarmentDrawing.jsx';
import variants from '../photo-variants.json';

function responsiveSources(image) {
  if (Object.hasOwn(variants.catalog, image)) {
    const { base, widths } = variants.catalog[image];
    return widths.map((width) => `${base}.${width}.webp ${width}w`).join(', ');
  }
  const upload = /^\/api\/uploads\/([a-f0-9]{24}\.(?:jpg|png|webp))$/.exec(image);
  if (upload) {
    const { prefix, widths } = variants.uploads;
    return widths.map((width) => `${prefix}/${upload[1]}/${width}.webp ${width}w`).join(', ');
  }
}

function Photo({ image, type, color, name, sizes, fit, priority }) {
  const [error, setError] = useState(null);
  if (!image || error === 'original') {
    return (
      <div className="absolute inset-0 grid place-items-center p-[10%]">
        <GarmentDrawing type={type} color={color} name={name} square={false} bg="bg-transparent" className="h-full" />
      </div>
    );
  }

  const srcSet = error === null ? responsiveSources(image) : undefined;
  return (
    <img
      key={srcSet ? 'responsive' : 'original'}
      src={image}
      srcSet={srcSet}
      sizes={srcSet ? (priority ? sizes : `auto, ${sizes}`) : undefined}
      alt={name}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      onError={() => setError(srcSet ? 'responsive' : 'original')}
      className={`absolute inset-0 h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
    />
  );
}

/**
 * A product picture. `image` is the photo URL the admin set for the product; when it is empty (or fails to load) the
 * garment is drawn in the chosen colour instead. `type` and `color` drive the drawing. A photo is one fixed colour,
 * so `color` only recolours the fallback.
 *
 *  - `ratio` sets the box shape (default portrait 4:5, like fashion product shots).
 *  - `fit="contain"` shows the whole picture instead of cropping it to the box.
 *  - `priority` starts the fetch eagerly for the first visible photo.
 *  - `sizes` describes the rendered width for eager images and browsers without automatic lazy-image sizing.
 */
export default function ProductImage({ image, type, color, name, className = '', ratio = 'aspect-[4/5]', fit = 'cover', priority = false, sizes = '100vw', bg = 'bg-brand-200' }) {
  return (
    <div className={`relative w-full overflow-hidden ${ratio} ${bg} ${className}`}>
      <Photo key={image ?? ''} image={image} type={type} color={color} name={name} fit={fit} priority={priority} sizes={sizes} />
    </div>
  );
}
