'use client';

import { ImagePlus, Loader2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiClient, ApiClientError } from '@/lib/api-client';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: 'avatars' | 'salons/logos' | 'salons/covers' | 'salons/gallery' | 'services';
  aspectHint?: string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  folder,
  aspectHint,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const res = await apiClient.uploads.uploadImage(file, folder);
      onChange(res.data.url);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Could not upload image. You may paste a direct https:// image URL instead.';
      setUploadError(message);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        {aspectHint && <span className="text-xs text-ink-muted">{aspectHint}</span>}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line-strong bg-elevated">
          {value ? (
            <img src={value} alt={label} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5 text-champagne/70" />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <Input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="flex-1"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 text-champagne" />
                Cloudinary Upload
              </>
            )}
          </Button>
        </div>
      </div>

      {uploadError && <p className="text-xs text-rose-500 dark:text-rose-400">{uploadError}</p>}
    </div>
  );
}
