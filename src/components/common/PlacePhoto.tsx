import React, {useEffect, useMemo, useRef, useState} from 'react';
import {getPlaceImageSrc} from '../../data/placeImages';
import {
  getCachedPlacePhoto,
  markPlacePhotoBroken,
  resolvePlacePhoto,
} from '../../services/placePhotoService';
import type {PlaceCategory} from '../../types/krowd';
import {CategoryIcon} from './CategoryIcon';

export const PlacePhoto: React.FC<{
  placeId?: string;
  imageKey: string;
  imageUrl?: string;
  name: string;
  neighborhood?: string;
  address?: string;
  category: PlaceCategory;
  priority?: boolean;
  className?: string;
}> = React.memo(
  ({
    placeId,
    imageKey,
    imageUrl,
    name,
    neighborhood,
    address,
    category,
    priority = false,
    className = 'w-full h-full object-cover',
  }) => {
    const cleanInitialUrl = imageUrl && imageUrl.trim().length > 0 ? imageUrl.trim() : undefined;

    const query = useMemo(
      () => ({
        placeId,
        name,
        neighborhood,
        address,
        category,
      }),
      [placeId, name, neighborhood, address, category]
    );

    const [dynamicUrl, setDynamicUrl] = useState<string | null | undefined>(() =>
      cleanInitialUrl ? undefined : getCachedPlacePhoto(query)
    );
    const [initialUrlFailed, setInitialUrlFailed] = useState(false);
    const [fallbackStage, setFallbackStage] = useState<'primary' | 'category' | 'icon'>('primary');
    const [imgLoaded, setImgLoaded] = useState(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);

    // Reset state whenever the target place changes
    useEffect(() => {
      setInitialUrlFailed(false);
      setFallbackStage('primary');
      setImgLoaded(false);
      if (cleanInitialUrl) {
        setDynamicUrl(undefined);
      } else {
        setDynamicUrl(getCachedPlacePhoto(query));
      }
    }, [cleanInitialUrl, query]);

    // Trigger real-photo resolution when no static imageUrl is present (or if static imageUrl errored)
    useEffect(() => {
      const needsLookup = !cleanInitialUrl || initialUrlFailed;
      if (!needsLookup) return;

      const cached = getCachedPlacePhoto(query);
      if (cached !== undefined) {
        setDynamicUrl(cached);
        if (cached === null) {
          setFallbackStage('category');
        }
        return;
      }

      let cancelled = false;
      let started = false;

      const startResolve = () => {
        if (started || cancelled) return;
        started = true;
        resolvePlacePhoto(query, {priority}).then((resolved) => {
          if (cancelled) return;
          setDynamicUrl(resolved);
          if (resolved === null) {
            setFallbackStage('category');
          }
        });
      };

      if (priority || typeof IntersectionObserver === 'undefined') {
        startResolve();
        return () => {
          cancelled = true;
        };
      }

      const el = containerRef.current;
      if (!el) {
        startResolve();
        return () => {
          cancelled = true;
        };
      }

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            startResolve();
          }
        },
        {rootMargin: '280px'}
      );
      observer.observe(el);

      return () => {
        cancelled = true;
        observer.disconnect();
      };
    }, [cleanInitialUrl, initialUrlFailed, priority, query]);

    const activeSrc = useMemo(() => {
      if (fallbackStage === 'icon') return null;
      if (fallbackStage === 'category') return getPlaceImageSrc(imageKey);
      if (cleanInitialUrl && !initialUrlFailed) return cleanInitialUrl;
      if (typeof dynamicUrl === 'string' && dynamicUrl.length > 0) return dynamicUrl;
      if (dynamicUrl === null) return getPlaceImageSrc(imageKey);
      return null; // Still resolving -> show shimmer
    }, [cleanInitialUrl, dynamicUrl, fallbackStage, imageKey, initialUrlFailed]);

    useEffect(() => {
      setImgLoaded(false);
      if (activeSrc && imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
        setImgLoaded(true);
      }
    }, [activeSrc]);

    const handleError = () => {
      if (cleanInitialUrl && !initialUrlFailed && activeSrc === cleanInitialUrl) {
        setInitialUrlFailed(true);
        return;
      }
      if (typeof dynamicUrl === 'string' && activeSrc === dynamicUrl) {
        markPlacePhotoBroken(query, dynamicUrl);
        setDynamicUrl(null);
        setFallbackStage('category');
        return;
      }
      setFallbackStage('icon');
    };

    if (fallbackStage === 'icon') {
      return (
        <div
          ref={containerRef}
          className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E6F4D7] to-[#F2FAE8] text-[#1A211C] p-4 text-center ${className}`}
        >
          <CategoryIcon category={category} className="w-6 h-6 text-[#84CC16] mb-1.5" />
          <span className="text-xs font-medium text-[#627065] line-clamp-2">{name}</span>
        </div>
      );
    }

    return (
      <div ref={containerRef} className="relative w-full h-full">
        {!imgLoaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#E6F4D7] via-[#F2FAE8] to-[#E6F4D7] animate-pulse"
          />
        )}
        {activeSrc && (
          <img
            ref={imgRef}
            src={activeSrc}
            alt={name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={handleError}
            className={`${className} transition-opacity duration-200 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>
    );
  }
);
