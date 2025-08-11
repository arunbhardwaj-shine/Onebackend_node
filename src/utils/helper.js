export function getImageUrl(path, folderName) {
  if (!path) return null;
  // If it's already a full URL
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `https://onesourcedoc.s3.eu-west-1.amazonaws.com/${folderName}/${path.replace(/^\/+/, '')}`;
}
