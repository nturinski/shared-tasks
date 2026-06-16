import { useEffect, useRef } from "react";
import { loadGoogleMaps } from "../utils/googleMaps";

export interface PlaceSelection {
  location: string;
  latitude: number | null;
  longitude: number | null;
}

interface Props {
  value: string;
  onChange: (location: string) => void;
  onSelect: (place: PlaceSelection) => void;
  placeholder?: string;
  className?: string;
}

/**
 * A styled text input with Google Places autocomplete attached. Typing shows
 * Google's place/restaurant suggestions; selecting one reports the place name
 * plus its coordinates. When the Maps SDK is unavailable (no API key), it
 * degrades to an ordinary text input.
 */
export default function LocationAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder,
  className,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  // Keep the latest onSelect without re-initializing the Autocomplete widget.
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;

    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !maps || !inputRef.current || autocompleteRef.current) return;

        const autocomplete = new maps.places.Autocomplete(inputRef.current, {
          fields: ["name", "formatted_address", "geometry"],
        });
        autocompleteRef.current = autocomplete;

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          const name =
            place.name || place.formatted_address || inputRef.current?.value || "";
          const loc = place.geometry?.location;
          onSelectRef.current({
            location: name,
            latitude: loc ? loc.lat() : null,
            longitude: loc ? loc.lng() : null,
          });
        });
      })
      .catch(() => {
        // SDK failed to load — the plain input keeps working.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <input
      ref={inputRef}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={className}
    />
  );
}
