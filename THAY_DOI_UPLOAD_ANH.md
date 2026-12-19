# Tóm tắt chỉnh sửa: Upload ảnh món ăn (Multer + Kiểm tra định dạng & dung lượng ở server)

> Tài liệu này tổng hợp toàn bộ thay đổi đã thực hiện để gửi cho đồng nghiệp review hoặc áp dụng lại.

## 1. Mục tiêu đã hoàn thành

- Nâng cấp **Multer** lên **`^2.5.0`** (vá cảnh báo bảo mật và lỗi deprecate của Multer 1.x).
- Hoàn thiện **kiểm tra định dạng & dung lượng ở server** nhiều lớp (Multer `fileFilter` + giới hạn `limits` + hậu kiểm **magic bytes / chữ ký nhị phân** + chặn SVG XSS + kiểm tra file rỗng + kiểm tra khớp extension/MIME + tự động dọn file lỗi trên đĩa).
- Hỗ trợ thêm API lấy cấu hình upload (`GET /api/uploads/config`) và API upload nhiều ảnh (`POST /api/uploads/multiple`, rollback sạch toàn bộ batch nếu 1 ảnh không hợp lệ).
- Xử lý đúng tên file tiếng Việt (UTF-8) thay vì bị lỗi mojibake do Busboy/Multer mặc định đọc `latin1`.
- Bảo vệ URL ảnh trong công thức (chỉ cho phép `/images/`, `/uploads/`, `http://`, `https://`, chặn `javascript:`) và tự động dọn file ảnh cục bộ không còn công thức nào tham chiếu khi xóa công thức.
- Nâng cấp giao diện upload ảnh phía client: **kéo-thả (drag & drop)**, thanh **tiến trình tải lên (%)**, **badge thông tin ảnh** sau khi server xác nhận, **thông báo lỗi inline**, nút **đổi/gỡ ảnh**, **reset input file** khi chọn lại cùng 1 ảnh, và đồng bộ cấu hình từ `GET /api/uploads/config`.

## 2. Danh sách file đã chỉnh sửa (16 file)

### Backend (`server/`)
- `server/package.json` & `server/package-lock.json` — Nâng cấp `multer` lên 2.x (`^2.5.0`).
- `server/.env.example` — Bổ sung cấu hình tùy chọn `MAX_IMAGE_SIZE_MB=5`, `MAX_UPLOAD_FILES=5`.
- `server/src/middleware/uploadMiddleware.js` — Tạo thư mục `uploads/` nếu thiếu; chuẩn hóa tên file UTF-8 + UUID; kiểm tra MIME + extension + dung lượng + file 0 byte + chữ ký nhị phân (magic bytes) cho JPG/PNG/WEBP/GIF; dọn file lỗi an toàn (chống path traversal).
- `server/src/controllers/uploadController.js` — Thêm `getUploadConfig`, `uploadImages`; trả đầy đủ metadata (`url`, `filename`, `originalName`, `mimeType`, `format`, `size`, `sizeFormatted`).
- `server/src/routes/uploadRoutes.js` — Gắn `GET /api/uploads/config`, `POST /api/uploads`, `POST /api/uploads/multiple` kèm `verifyUploadedImages`.
- `server/src/middleware/errorMiddleware.js` — Trả đúng HTTP status (`413` cho quá dung lượng, `400` cho quá số lượng / sai field / thiếu field) và thông điệp tiếng Việt theo cấu hình động.
- `server/src/app.js` — Phục vụ `/uploads` an toàn hơn (`index: false`, `dotfiles: 'ignore'`, `maxAge: '7d'`).
- `server/src/routes/recipeRoutes.js` — Validate `imageUrl` và `steps.*.imageUrl` (chỉ chấp nhận `/images/`, `/uploads/`, `http://`, `https://`).
- `server/src/controllers/recipeController.js` — Dọn ảnh cục bộ mồ côi trong `uploads/` khi xóa công thức (chỉ xóa khi không còn công thức nào khác tham chiếu).

### Frontend (`client/`)
- `client/src/utils/constants.js` — Thêm `IMAGE_UPLOAD_CONFIG`.
- `client/src/utils/formatters.js` — Thêm `formatFileSize(bytes)`.
- `client/src/utils/validators.js` — Thêm `isValidImageUrl`, `validateImageFile` và tích hợp vào `validateRecipeForm`.
- `client/src/services/uploadService.js` — Thêm `getConfig`, `uploadMultipleImages`, hỗ trợ `onProgress` cho Axios.
- `client/src/components/recipe/RecipeForm.jsx` — Khu vực upload kéo-thả, progress bar, preview + metadata badge, nút đổi/gỡ ảnh, lỗi inline, đồng bộ policy từ server.
- `client/src/components/recipe/DynamicStepsInput.jsx` — Kiểm tra định dạng/dung lượng trước khi gửi, hiển thị % tiến trình, lỗi inline, nút xóa ảnh bước làm, reset input file.

## 3. Cơ chế kiểm tra ảnh ở server

| Lớp kiểm tra | Nội dung | Mã HTTP khi lỗi |
| --- | --- | --- |
| Xác thực | Yêu cầu JWT hợp lệ (`protect`) | `401` |
| Multer `fileFilter` | Chặn MIME khác `image/jpeg`, `image/png`, `image/webp`, `image/gif` (chặn cả `image/svg+xml` để tránh XSS) | `415` |
| Extension vs MIME | Extension (`.jpg/.jpeg/.png/.webp/.gif`) bắt buộc khớp MIME khai báo | `415` |
| Multer `limits` | Giới hạn dung lượng mỗi ảnh (mặc định `5MB`, chỉnh qua `MAX_IMAGE_SIZE_MB`) và số file/lần (mặc định `5`) | `413` / `400` |
| File rỗng | Từ chối tệp 0 byte và xóa khỏi đĩa | `400` |
| Magic bytes | Đọc 16 byte đầu file để xác thực chữ ký JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), GIF (`GIF87a/GIF89a`), WEBP (`RIFF...WEBP`) và đối chiếu khớp với MIME khai báo | `415` |
| Rollback batch | Nếu bất kỳ file nào trong batch lỗi, xóa toàn bộ file vừa tải của request đó | — |

## 4. API Upload

### `GET /api/uploads/config` (Công khai)
Trả về quy tắc upload hiện hành của server:
```json
{
  "success": true,
  "data": {
    "allowedMimeTypes": ["image/jpeg", "image/png", "image/webp", "image/gif"],
    "allowedExtensions": [".jpg", ".jpeg", ".png", ".webp", ".gif"],
    "allowedLabels": ["JPG", "PNG", "WEBP", "GIF"],
    "maxFileSizeBytes": 5242880,
    "maxFileSizeMB": 5,
    "maxFiles": 5
  }
}
```

### `POST /api/uploads` (Cần JWT — `multipart/form-data`, field: `image`)
```json
{
  "success": true,
  "message": "Tải ảnh lên thành công",
  "data": {
    "url": "/uploads/pho-bo-ha-noi-1797670526319-0d67a3b9-f5e.jpg",
    "filename": "pho-bo-ha-noi-1797670526319-0d67a3b9-f5e.jpg",
    "originalName": "Phở Bò Hà Nội.jpg",
    "mimeType": "image/jpeg",
    "format": "JPG",
    "size": 184320,
    "sizeFormatted": "180.0 KB"
  }
}
```

### `POST /api/uploads/multiple` (Cần JWT — `multipart/form-data`, field: `images`, tối đa `MAX_UPLOAD_FILES`)
```json
{
  "success": true,
  "message": "Đã tải lên 2 ảnh thành công",
  "data": {
    "items": [
      {
        "url": "/uploads/...",
        "filename": "...",
        "originalName": "...",
        "mimeType": "image/jpeg",
        "format": "JPG",
        "size": 184320,
        "sizeFormatted": "180.0 KB"
      }
    ],
    "count": 2
  }
}
```

## 5. Hướng dẫn áp dụng & chạy thử

1. Cài đặt / cập nhật dependencies:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
2. Kiểm tra `server/.env`:
   - Điền mật khẩu MongoDB Atlas thật vào `MONGODB_URI` (thay placeholder `<db_password>`; nếu chưa thay, backend sẽ báo `bad auth : authentication failed`).
   - Tùy chọn thêm `MAX_IMAGE_SIZE_MB=5` và `MAX_UPLOAD_FILES=5`.
3. Chạy ứng dụng:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
4. Mở `http://localhost:5173`, đăng nhập và vào trang đăng/sửa công thức để thử tải ảnh đại diện & ảnh từng bước.
5. Gợi ý kiểm thử nhanh API bằng `curl` (thay `<TOKEN>`):
   ```bash
   curl http://localhost:5000/api/uploads/config
   curl -X POST http://localhost:5000/api/uploads -H "Authorization: Bearer <TOKEN>" -F "image=@anh-mon-an.jpg"
   ```

## 6. Kết quả kiểm thử đã chạy

- `npm --prefix client run build`: Thành công (`dist/` build sạch trong 1.76s, không lỗi).
- Vite dev server: Đang chạy tại `http://localhost:5173/` (HTTP `200`).
- Kiểm thử tự động 14 tình huống backend HTTP (`multipart/form-data` thật):
  - `GET /api/health` → `200`
  - `GET /api/uploads/config` → `200`
  - `POST /api/uploads` không có JWT → `401`
  - Upload hợp lệ JPG (tên tiếng Việt `Phở Bò Hà Nội.jpg` → `pho-bo-ha-noi-...jpg`, `originalName` giữ nguyên tiếng Việt UTF-8), PNG, WEBP, GIF → `201` + phục vụ tĩnh tại `/uploads/...`
  - Chặn SVG (`image/svg+xml`) & PDF (`application/pdf`) → `415`
  - Chặn file HTML giả mạo đuôi `.jpg` + header `image/jpeg` → `415` & tự xóa khỏi đĩa
  - Chặn PNG thật nhưng đặt đuôi `.jpg` / header `image/jpeg` → `415` & tự xóa khỏi đĩa
  - Chặn đuôi `.php` kèm MIME `image/jpeg` → `415`
  - Chặn file rỗng 0 byte → `400` & tự xóa khỏi đĩa
  - Chặn file > 5MB → `413`
  - Chặn thiếu file / sai tên field (`photo`) → `400`
  - Upload nhiều ảnh hợp lệ (2 ảnh) → `201`
  - Upload nhiều ảnh có 1 file giả mạo → `415` & rollback sạch toàn bộ file trong batch
  - Upload quá `MAX_UPLOAD_FILES` (6 > 5) → `400`

## 7. Chi tiết Git Diff (không gồm `server/package-lock.json`)

```diff
diff --git a/client/src/components/recipe/DynamicStepsInput.jsx b/client/src/components/recipe/DynamicStepsInput.jsx
index 395789b..7f77641 100644
--- a/client/src/components/recipe/DynamicStepsInput.jsx
+++ b/client/src/components/recipe/DynamicStepsInput.jsx
@@ -1,9 +1,11 @@
 import { useState } from 'react';
-import { Plus, Trash2, Upload } from 'lucide-react';
+import { Plus, Trash2, Upload, X, AlertCircle } from 'lucide-react';
 import Button from '../ui/Button';
 import Textarea from '../ui/Textarea';
 import Input from '../ui/Input';
 import { uploadService } from '../../services/uploadService';
+import { IMAGE_UPLOAD_CONFIG } from '../../utils/constants';
+import { validateImageFile } from '../../utils/validators';
 import { extractErrorMessage, getImageUrl } from '../../utils/formatters';
 import { useToast } from '../../context/ToastContext';
 
@@ -13,14 +15,34 @@ export const createEmptyStep = () => ({
   imageUrl: '',
 });
 
-const DynamicStepsInput = ({ items = [], onChange, errors = [], listError = '' }) => {
+const DynamicStepsInput = ({
+  items = [],
+  onChange,
+  errors = [],
+  listError = '',
+  uploadPolicy = {},
+}) => {
   const { showToast } = useToast();
   const [uploadingUid, setUploadingUid] = useState(null);
+  const [uploadProgressMap, setUploadProgressMap] = useState({});
+  const [stepUploadErrors, setStepUploadErrors] = useState({});
+
+  const acceptAttr = [
+    ...(uploadPolicy.allowedMimeTypes || IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES),
+    ...(uploadPolicy.allowedExtensions || IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS),
+  ].join(',');
+  const acceptedLabels = (uploadPolicy.allowedLabels || IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS).join(
+    ', '
+  );
+  const maxMB = uploadPolicy.maxFileSizeMB || IMAGE_UPLOAD_CONFIG.MAX_SIZE_MB;
 
   const handleFieldChange = (uid, field, value) => {
     onChange(
       items.map((step) => (step._uid === uid ? { ...step, [field]: value } : step))
     );
+    if (field === 'imageUrl' && stepUploadErrors[uid]) {
+      setStepUploadErrors((prev) => ({ ...prev, [uid]: '' }));
+    }
   };
 
   const handleAdd = () => {
@@ -32,17 +54,36 @@ const DynamicStepsInput = ({ items = [], onChange, errors = [], listError = '' }
     onChange(items.filter((step) => step._uid !== uid));
   };
 
-  const handleUploadStepImage = async (uid, file) => {
+  const handleUploadStepImage = async (uid, inputEl) => {
+    const file = inputEl?.files?.[0];
     if (!file) return;
+
+    const validationError = validateImageFile(file, uploadPolicy);
+    if (validationError) {
+      setStepUploadErrors((prev) => ({ ...prev, [uid]: validationError }));
+      showToast(validationError, 'error');
+      inputEl.value = '';
+      return;
+    }
+
+    setStepUploadErrors((prev) => ({ ...prev, [uid]: '' }));
     setUploadingUid(uid);
+    setUploadProgressMap((prev) => ({ ...prev, [uid]: 0 }));
     try {
-      const res = await uploadService.uploadImage(file);
+      const res = await uploadService.uploadImage(file, {
+        onProgress: (percent) =>
+          setUploadProgressMap((prev) => ({ ...prev, [uid]: percent })),
+      });
       handleFieldChange(uid, 'imageUrl', res.data.url);
       showToast('Đã tải ảnh bước làm lên', 'success');
     } catch (err) {
-      showToast(extractErrorMessage(err), 'error');
+      const message = extractErrorMessage(err);
+      setStepUploadErrors((prev) => ({ ...prev, [uid]: message }));
+      showToast(message, 'error');
     } finally {
       setUploadingUid(null);
+      setUploadProgressMap((prev) => ({ ...prev, [uid]: 0 }));
+      if (inputEl) inputEl.value = '';
     }
   };
 
@@ -54,7 +95,7 @@ const DynamicStepsInput = ({ items = [], onChange, errors = [], listError = '' }
             Các bước thực hiện <span className="text-red-500">*</span>
           </h3>
           <p className="text-xs text-stone-500 dark:text-slate-400">
-            Mô tả từng bước cụ thể, có thể đính kèm ảnh minh họa (URL hoặc tải ảnh lên).
+            Mô tả từng bước cụ thể, có thể đính kèm ảnh ({acceptedLabels}, tối đa {maxMB}MB).
           </p>
         </div>
         <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
@@ -68,6 +109,9 @@ const DynamicStepsInput = ({ items = [], onChange, errors = [], listError = '' }
       <div className="space-y-4">
         {items.map((step, idx) => {
           const rowErr = errors[idx] || {};
+          const uploadErr = stepUploadErrors[step._uid];
+          const progress = uploadProgressMap[step._uid] || 0;
+          const isUploading = uploadingUid === step._uid;
           return (
             <div
               key={step._uid}
@@ -108,31 +152,54 @@ const DynamicStepsInput = ({ items = [], onChange, errors = [], listError = '' }
                     placeholder="/images/step-cook.svg hoặc https://..."
                     value={step.imageUrl || ''}
                     onChange={(e) => handleFieldChange(step._uid, 'imageUrl', e.target.value)}
+                    error={rowErr.imageUrl}
                   />
                 </div>
-                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">
+                <label
+                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 ${
+                    isUploading ? 'cursor-wait opacity-70' : 'cursor-pointer'
+                  }`}
+                >
                   <Upload className="h-4 w-4" aria-hidden="true" />
-                  {uploadingUid === step._uid ? 'Đang tải...' : 'Tải ảnh'}
+                  {isUploading ? `Đang tải (${progress}%)...` : 'Tải ảnh'}
                   <input
                     type="file"
-                    accept="image/*"
+                    accept={acceptAttr}
                     className="hidden"
-                    disabled={uploadingUid === step._uid}
-                    onChange={(e) => handleUploadStepImage(step._uid, e.target.files?.[0])}
+                    disabled={isUploading}
+                    onChange={(e) => handleUploadStepImage(step._uid, e.target)}
                   />
                 </label>
               </div>
 
+              {uploadErr && (
+                <p
+                  role="alert"
+                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
+                >
+                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
+                  <span>{uploadErr}</span>
+                </p>
+              )}
+
               {step.imageUrl && (
-                <div className="mt-2.5">
+                <div className="relative mt-2.5 inline-block">
                   <img
                     src={getImageUrl(step.imageUrl)}
                     alt={`Minh họa bước ${idx + 1}`}
                     onError={(e) => {
                       e.currentTarget.style.display = 'none';
                     }}
-                    className="h-28 w-48 rounded-lg object-cover border border-stone-200 dark:border-slate-700"
+                    className="h-28 w-48 rounded-lg border border-stone-200 object-cover dark:border-slate-700"
                   />
+                  <button
+                    type="button"
+                    onClick={() => handleFieldChange(step._uid, 'imageUrl', '')}
+                    aria-label={`Xóa ảnh bước ${idx + 1}`}
+                    className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-stone-900/70 text-white hover:bg-red-600"
+                  >
+                    <X className="h-3.5 w-3.5" />
+                  </button>
                 </div>
               )}
             </div>
diff --git a/client/src/components/recipe/RecipeForm.jsx b/client/src/components/recipe/RecipeForm.jsx
index 102d6d2..5602f1c 100644
--- a/client/src/components/recipe/RecipeForm.jsx
+++ b/client/src/components/recipe/RecipeForm.jsx
@@ -1,5 +1,5 @@
-import { useState, useRef } from 'react';
-import { Upload, AlertCircle } from 'lucide-react';
+import { useState, useRef, useEffect } from 'react';
+import { Upload, AlertCircle, Image as ImageIcon, X, CheckCircle2 } from 'lucide-react';
 import Input from '../ui/Input';
 import Select from '../ui/Select';
 import Textarea from '../ui/Textarea';
@@ -8,12 +8,20 @@ import DynamicIngredientsInput, {
   createEmptyIngredient,
 } from './DynamicIngredientsInput';
 import DynamicStepsInput, { createEmptyStep } from './DynamicStepsInput';
-import { DIFFICULTY_OPTIONS } from '../../utils/constants';
-import { validateRecipeForm } from '../../utils/validators';
+import { DIFFICULTY_OPTIONS, IMAGE_UPLOAD_CONFIG } from '../../utils/constants';
+import { validateRecipeForm, validateImageFile } from '../../utils/validators';
 import { uploadService } from '../../services/uploadService';
-import { extractErrorMessage, getImageUrl } from '../../utils/formatters';
+import { extractErrorMessage, formatFileSize, getImageUrl } from '../../utils/formatters';
 import { useToast } from '../../context/ToastContext';
 
+const DEFAULT_UPLOAD_POLICY = {
+  allowedMimeTypes: IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES,
+  allowedExtensions: IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS,
+  allowedLabels: IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS,
+  maxFileSizeBytes: IMAGE_UPLOAD_CONFIG.MAX_SIZE_BYTES,
+  maxFileSizeMB: IMAGE_UPLOAD_CONFIG.MAX_SIZE_MB,
+};
+
 const buildInitialState = (initialData) => {
   if (!initialData) {
     return {
@@ -65,9 +73,32 @@ const RecipeForm = ({
   const { showToast } = useToast();
   const [form, setForm] = useState(() => buildInitialState(initialData));
   const [errors, setErrors] = useState({});
+  const [uploadPolicy, setUploadPolicy] = useState(DEFAULT_UPLOAD_POLICY);
   const [uploadingCover, setUploadingCover] = useState(false);
+  const [uploadProgress, setUploadProgress] = useState(0);
+  const [uploadError, setUploadError] = useState('');
+  const [uploadedMeta, setUploadedMeta] = useState(null);
+  const [isDragging, setIsDragging] = useState(false);
+  const coverInputRef = useRef(null);
   const errorBannerRef = useRef(null);
 
+  useEffect(() => {
+    let active = true;
+    uploadService
+      .getConfig()
+      .then((res) => {
+        if (active && res?.data) {
+          setUploadPolicy((prev) => ({ ...prev, ...res.data }));
+        }
+      })
+      .catch(() => {
+        // Fallback về cấu hình mặc định nếu không gọi được endpoint config
+      });
+    return () => {
+      active = false;
+    };
+  }, []);
+
   const categoryOptions = categories.map((cat) => ({
     value: cat._id,
     label: cat.name,
@@ -78,22 +109,65 @@ const RecipeForm = ({
     if (errors[field]) {
       setErrors((prev) => ({ ...prev, [field]: '' }));
     }
+    if (field === 'imageUrl') {
+      setUploadError('');
+    }
   };
 
   const handleCoverUpload = async (file) => {
     if (!file) return;
+
+    setUploadError('');
+    const validationError = validateImageFile(file, uploadPolicy);
+    if (validationError) {
+      setUploadError(validationError);
+      showToast(validationError, 'error');
+      if (coverInputRef.current) coverInputRef.current.value = '';
+      return;
+    }
+
     setUploadingCover(true);
+    setUploadProgress(0);
     try {
-      const res = await uploadService.uploadImage(file);
+      const res = await uploadService.uploadImage(file, {
+        onProgress: (percent) => setUploadProgress(percent),
+      });
       handleFieldChange('imageUrl', res.data.url);
-      showToast('Đã tải ảnh đại diện món ăn', 'success');
+      setUploadedMeta({
+        originalName: res.data.originalName || file.name,
+        format: res.data.format || '',
+        sizeFormatted: res.data.sizeFormatted || formatFileSize(file.size),
+      });
+      showToast('Đã tải ảnh đại diện món ăn thành công', 'success');
     } catch (err) {
-      showToast(extractErrorMessage(err), 'error');
+      const message = extractErrorMessage(err);
+      setUploadError(message);
+      showToast(message, 'error');
     } finally {
       setUploadingCover(false);
+      setUploadProgress(0);
+      if (coverInputRef.current) coverInputRef.current.value = '';
+    }
+  };
+
+  const handleDropCover = (e) => {
+    e.preventDefault();
+    e.stopPropagation();
+    setIsDragging(false);
+    if (uploadingCover) return;
+    const file = e.dataTransfer?.files?.[0];
+    if (file) {
+      handleCoverUpload(file);
     }
   };
 
+  const handleClearCover = () => {
+    handleFieldChange('imageUrl', '');
+    setUploadedMeta(null);
+    setUploadError('');
+    if (coverInputRef.current) coverInputRef.current.value = '';
+  };
+
   const handleSubmit = async (e) => {
     e.preventDefault();
     const validationErrors = validateRecipeForm(form);
@@ -129,6 +203,13 @@ const RecipeForm = ({
   };
 
   const hasErrors = Object.keys(errors).length > 0;
+  const acceptedLabels = (uploadPolicy.allowedLabels || IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS).join(
+    ', '
+  );
+  const acceptAttr = [
+    ...(uploadPolicy.allowedMimeTypes || IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES),
+    ...(uploadPolicy.allowedExtensions || IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS),
+  ].join(',');
 
   return (
     <form onSubmit={handleSubmit} noValidate className="space-y-8">
@@ -230,40 +311,175 @@ const RecipeForm = ({
           />
         </div>
 
-        <div className="md:col-span-2 space-y-2">
-          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
-            <div className="flex-1">
-              <Input
-                id="recipe-imageUrl"
-                name="imageUrl"
-                label="Ảnh đại diện món ăn (URL hoặc tải ảnh)"
-                placeholder="/images/pho-bo.svg hoặc https://..."
-                value={form.imageUrl}
-                onChange={(e) => handleFieldChange('imageUrl', e.target.value)}
-              />
-            </div>
-            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
-              <Upload className="h-4 w-4" aria-hidden="true" />
-              {uploadingCover ? 'Đang tải...' : 'Tải ảnh từ máy'}
-              <input
-                type="file"
-                accept="image/*"
-                className="hidden"
-                disabled={uploadingCover}
-                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
-              />
+        <div className="space-y-3 md:col-span-2">
+          <div className="flex flex-wrap items-center justify-between gap-2">
+            <label
+              htmlFor="recipe-imageUrl"
+              className="block text-sm font-medium text-stone-700 dark:text-slate-200"
+            >
+              Ảnh đại diện món ăn
             </label>
+            <span className="text-xs text-stone-500 dark:text-slate-400">
+              Định dạng: {acceptedLabels} • Tối đa {uploadPolicy.maxFileSizeMB}MB
+            </span>
           </div>
-          {form.imageUrl && (
-            <img
-              src={getImageUrl(form.imageUrl)}
-              alt="Xem trước ảnh món ăn"
-              onError={(e) => {
-                e.currentTarget.src = '/images/default-recipe.svg';
-              }}
-              className="h-44 w-full max-w-sm rounded-xl border border-stone-200 object-cover dark:border-slate-700"
+
+          <div
+            onDragOver={(e) => {
+              e.preventDefault();
+              if (!uploadingCover) setIsDragging(true);
+            }}
+            onDragLeave={() => setIsDragging(false)}
+            onDrop={handleDropCover}
+            className={`relative rounded-2xl border-2 border-dashed p-5 transition-colors ${
+              isDragging
+                ? 'border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-950/30'
+                : uploadError
+                  ? 'border-red-300 bg-red-50/40 dark:border-red-800 dark:bg-red-950/20'
+                  : 'border-stone-300 bg-stone-50/60 hover:border-stone-400 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-600'
+            }`}
+          >
+            <input
+              ref={coverInputRef}
+              type="file"
+              accept={acceptAttr}
+              className="hidden"
+              disabled={uploadingCover}
+              onChange={(e) => handleCoverUpload(e.target.files?.[0])}
             />
+
+            {form.imageUrl ? (
+              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
+                <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-white sm:w-64 dark:border-slate-700 dark:bg-slate-900">
+                  <img
+                    src={getImageUrl(form.imageUrl)}
+                    alt="Xem trước ảnh món ăn"
+                    onError={(e) => {
+                      e.currentTarget.src = '/images/default-recipe.svg';
+                    }}
+                    className="h-full w-full object-cover"
+                  />
+                  <button
+                    type="button"
+                    onClick={handleClearCover}
+                    aria-label="Xóa ảnh đại diện"
+                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-stone-900/70 text-white hover:bg-red-600"
+                  >
+                    <X className="h-4 w-4" />
+                  </button>
+                </div>
+
+                <div className="flex-1 space-y-2.5">
+                  {uploadedMeta ? (
+                    <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
+                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
+                      <div className="min-w-0">
+                        <p className="truncate font-semibold">{uploadedMeta.originalName}</p>
+                        <p>
+                          {[uploadedMeta.format, uploadedMeta.sizeFormatted]
+                            .filter(Boolean)
+                            .join(' • ')}{' '}
+                          — Đã kiểm tra hợp lệ trên server
+                        </p>
+                      </div>
+                    </div>
+                  ) : (
+                    <p className="text-xs text-stone-500 dark:text-slate-400">
+                      Kéo thả ảnh khác vào khung này hoặc nhấn nút bên dưới để thay đổi.
+                    </p>
+                  )}
+
+                  <div className="flex flex-wrap gap-2">
+                    <Button
+                      type="button"
+                      variant="outline"
+                      size="sm"
+                      disabled={uploadingCover}
+                      onClick={() => coverInputRef.current?.click()}
+                    >
+                      <Upload className="h-4 w-4" aria-hidden="true" />
+                      {uploadingCover ? `Đang tải (${uploadProgress}%)...` : 'Đổi ảnh khác'}
+                    </Button>
+                    <Button
+                      type="button"
+                      variant="outline"
+                      size="sm"
+                      disabled={uploadingCover}
+                      onClick={handleClearCover}
+                    >
+                      Gỡ ảnh
+                    </Button>
+                  </div>
+                </div>
+              </div>
+            ) : (
+              <div className="flex flex-col items-center justify-center gap-2 py-4 text-center">
+                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
+                  <ImageIcon className="h-6 w-6" aria-hidden="true" />
+                </div>
+                <div>
+                  <p className="text-sm font-semibold text-stone-800 dark:text-slate-100">
+                    {isDragging
+                      ? 'Thả ảnh vào đây để tải lên'
+                      : 'Kéo thả ảnh món ăn vào đây hoặc chọn từ máy'}
+                  </p>
+                  <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
+                    Chấp nhận {acceptedLabels} • Dung lượng tối đa {uploadPolicy.maxFileSizeMB}MB
+                    (kiểm tra định dạng & chữ ký tệp ở server)
+                  </p>
+                </div>
+                <Button
+                  type="button"
+                  variant="outline"
+                  size="sm"
+                  className="mt-1"
+                  disabled={uploadingCover}
+                  onClick={() => coverInputRef.current?.click()}
+                >
+                  <Upload className="h-4 w-4" aria-hidden="true" />
+                  {uploadingCover ? `Đang tải (${uploadProgress}%)...` : 'Chọn ảnh từ máy'}
+                </Button>
+              </div>
+            )}
+
+            {uploadingCover && (
+              <div className="mt-4 space-y-1">
+                <div className="flex justify-between text-xs font-medium text-brand-700 dark:text-brand-300">
+                  <span>Đang tải ảnh và xác thực ở server...</span>
+                  <span>{uploadProgress}%</span>
+                </div>
+                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
+                  <div
+                    className="h-full rounded-full bg-brand-600 transition-all duration-150"
+                    style={{ width: `${uploadProgress}%` }}
+                  />
+                </div>
+              </div>
+            )}
+          </div>
+
+          {uploadError && (
+            <p
+              role="alert"
+              className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
+            >
+              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
+              <span>{uploadError}</span>
+            </p>
           )}
+
+          <Input
+            id="recipe-imageUrl"
+            name="imageUrl"
+            label="Hoặc dán URL ảnh"
+            placeholder="/images/pho-bo.svg hoặc https://..."
+            value={form.imageUrl}
+            onChange={(e) => {
+              setUploadedMeta(null);
+              handleFieldChange('imageUrl', e.target.value);
+            }}
+            error={errors.imageUrl}
+          />
         </div>
       </div>
 
@@ -288,6 +504,7 @@ const RecipeForm = ({
           }}
           errors={errors.stepItems || []}
           listError={errors.steps}
+          uploadPolicy={uploadPolicy}
         />
       </div>
 
diff --git a/client/src/services/uploadService.js b/client/src/services/uploadService.js
index 348813b..913962d 100644
--- a/client/src/services/uploadService.js
+++ b/client/src/services/uploadService.js
@@ -1,11 +1,39 @@
 import api from './api';
 
+const buildProgressHandler = (onProgress) => {
+  if (typeof onProgress !== 'function') return undefined;
+  return (progressEvent) => {
+    if (!progressEvent.total) return;
+    const percent = Math.min(
+      100,
+      Math.round((progressEvent.loaded * 100) / progressEvent.total)
+    );
+    onProgress(percent);
+  };
+};
+
 export const uploadService = {
-  uploadImage: async (file) => {
+  getConfig: async () => {
+    const { data } = await api.get('/uploads/config');
+    return data;
+  },
+
+  uploadImage: async (file, { onProgress } = {}) => {
     const formData = new FormData();
     formData.append('image', file);
     const { data } = await api.post('/uploads', formData, {
-      headers: { 'Content-Type': 'multipart/form-data' },
+      onUploadProgress: buildProgressHandler(onProgress),
+    });
+    return data;
+  },
+
+  uploadMultipleImages: async (files, { onProgress } = {}) => {
+    const formData = new FormData();
+    Array.from(files || []).forEach((file) => {
+      formData.append('images', file);
+    });
+    const { data } = await api.post('/uploads/multiple', formData, {
+      onUploadProgress: buildProgressHandler(onProgress),
     });
     return data;
   },
diff --git a/client/src/utils/constants.js b/client/src/utils/constants.js
index 50ed813..271e6b2 100644
--- a/client/src/utils/constants.js
+++ b/client/src/utils/constants.js
@@ -60,3 +60,13 @@ export const COMMON_UNITS = [
   'thìa canh',
   'thìa cà phê',
 ];
+
+export const IMAGE_UPLOAD_CONFIG = {
+  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
+  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
+  ALLOWED_LABELS: ['JPG', 'PNG', 'WEBP', 'GIF'],
+  ACCEPT_ATTR: 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif',
+  MAX_SIZE_MB: 5,
+  MAX_SIZE_BYTES: 5 * 1024 * 1024,
+  MAX_FILES: 5,
+};
diff --git a/client/src/utils/formatters.js b/client/src/utils/formatters.js
index 063923f..d3c1018 100644
--- a/client/src/utils/formatters.js
+++ b/client/src/utils/formatters.js
@@ -71,5 +71,12 @@ export const getImageUrl = (url) => {
   return url;
 };
 
+export const formatFileSize = (bytes = 0) => {
+  const num = Number(bytes) || 0;
+  if (num < 1024) return `${num} B`;
+  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
+  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
+};
+
 export const extractErrorMessage = (error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') =>
   error?.response?.data?.message || error?.message || fallback;
diff --git a/client/src/utils/validators.js b/client/src/utils/validators.js
index 9c146ed..742f6f4 100644
--- a/client/src/utils/validators.js
+++ b/client/src/utils/validators.js
@@ -1,6 +1,50 @@
+import { IMAGE_UPLOAD_CONFIG } from './constants';
+
 export const isValidEmail = (email = '') =>
   /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
 
+export const isValidImageUrl = (url = '') => {
+  const trimmed = String(url || '').trim();
+  if (!trimmed) return true;
+  return /^(\/images\/|\/uploads\/|https?:\/\/)/i.test(trimmed);
+};
+
+// Kiểm tra nhanh phía client để phản hồi UX ngay lập tức (server vẫn luôn kiểm tra lại nghiêm ngặt)
+export const validateImageFile = (file, config = {}) => {
+  if (!file) return 'Vui lòng chọn tệp ảnh';
+
+  const allowedMimeTypes = config.allowedMimeTypes || IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES;
+  const allowedExtensions = config.allowedExtensions || IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS;
+  const allowedLabels = config.allowedLabels || IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS;
+  const maxFileSizeMB = config.maxFileSizeMB || IMAGE_UPLOAD_CONFIG.MAX_SIZE_MB;
+  const maxFileSizeBytes =
+    config.maxFileSizeBytes || Math.round(maxFileSizeMB * 1024 * 1024);
+
+  const labelsText = allowedLabels.join(', ');
+  const fileName = String(file.name || '').toLowerCase();
+  const dotIdx = fileName.lastIndexOf('.');
+  const ext = dotIdx >= 0 ? fileName.slice(dotIdx) : '';
+  const mime = String(file.type || '').toLowerCase();
+
+  if (!allowedMimeTypes.includes(mime)) {
+    return `Định dạng tệp không hợp lệ. Chỉ chấp nhận ảnh ${labelsText}`;
+  }
+
+  if (!ext || !allowedExtensions.includes(ext)) {
+    return `Phần mở rộng "${ext || '(không có)'}" không được hỗ trợ. Chỉ chấp nhận ${labelsText}`;
+  }
+
+  if (!file.size || file.size <= 0) {
+    return 'Tệp ảnh rỗng (0 byte), vui lòng chọn ảnh khác';
+  }
+
+  if (file.size > maxFileSizeBytes) {
+    return `Kích thước ảnh vượt quá giới hạn ${maxFileSizeMB}MB`;
+  }
+
+  return '';
+};
+
 export const validateLoginForm = ({ email, password }) => {
   const errors = {};
   if (!email.trim()) {
@@ -44,6 +88,9 @@ export const validateRecipeForm = (form) => {
   if (!form.category) {
     errors.category = 'Vui lòng chọn loại món';
   }
+  if (form.imageUrl && !isValidImageUrl(form.imageUrl)) {
+    errors.imageUrl = 'URL ảnh không hợp lệ (chỉ chấp nhận http/https hoặc ảnh tải lên)';
+  }
   const prep = Number(form.prepTime);
   if (form.prepTime === '' || Number.isNaN(prep) || prep < 0) {
     errors.prepTime = 'Thời gian chuẩn bị phải là số >= 0';
@@ -75,6 +122,9 @@ export const validateRecipeForm = (form) => {
   const stepErrors = form.steps.map((step) => {
     const rowErr = {};
     if (!step.instruction.trim()) rowErr.instruction = 'Nhập hướng dẫn bước làm';
+    if (step.imageUrl && !isValidImageUrl(step.imageUrl)) {
+      rowErr.imageUrl = 'URL ảnh không hợp lệ (http/https hoặc ảnh tải lên)';
+    }
     return rowErr;
   });
 
diff --git a/server/.env.example b/server/.env.example
index 58f0a08..192e2cb 100644
--- a/server/.env.example
+++ b/server/.env.example
@@ -4,3 +4,5 @@ MONGODB_URI=mongodb+srv://nguyentuankiet6527_db_user:<db_password>@cluster0.2flc
 JWT_SECRET=thay_bang_chuoi_bi_mat_ngau_nhien_it_nhat_32_ky_tu
 JWT_EXPIRES_IN=7d
 CLIENT_URL=http://localhost:5173
+MAX_IMAGE_SIZE_MB=5
+MAX_UPLOAD_FILES=5
diff --git a/server/package.json b/server/package.json
index 8e7b9c5..34d9622 100644
--- a/server/package.json
+++ b/server/package.json
@@ -19,7 +19,7 @@
     "jsonwebtoken": "^9.0.2",
     "mongoose": "^8.9.5",
     "morgan": "^1.10.0",
-    "multer": "^1.4.5-lts.1"
+    "multer": "^2.5.0"
   },
   "devDependencies": {
     "nodemon": "^3.1.9"
diff --git a/server/src/app.js b/server/src/app.js
index bbee70a..e198225 100644
--- a/server/src/app.js
+++ b/server/src/app.js
@@ -57,8 +57,15 @@ if (process.env.NODE_ENV !== 'production') {
   app.use(morgan('dev'));
 }
 
-// Phục vụ ảnh tải lên
-app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));
+// Phục vụ ảnh tải lên (chặn liệt kê thư mục và tệp ẩn)
+app.use(
+  '/uploads',
+  express.static(path.resolve(__dirname, '../uploads'), {
+    index: false,
+    dotfiles: 'ignore',
+    maxAge: '7d',
+  })
+);
 
 app.get('/api/health', (_req, res) => {
   res.status(200).json({
diff --git a/server/src/controllers/recipeController.js b/server/src/controllers/recipeController.js
index 0d248c2..1182469 100644
--- a/server/src/controllers/recipeController.js
+++ b/server/src/controllers/recipeController.js
@@ -7,6 +7,7 @@ import MealPlan from '../models/MealPlan.js';
 import AppError from '../utils/AppError.js';
 import asyncHandler from '../utils/asyncHandler.js';
 import { escapeRegex, normalizeText } from '../utils/normalize.js';
+import { removeLocalUploadByUrl } from '../middleware/uploadMiddleware.js';
 
 const parseIngredientsQuery = (raw) => {
   if (!raw || typeof raw !== 'string') return [];
@@ -512,6 +513,12 @@ export const deleteRecipe = asyncHandler(async (req, res, next) => {
     return next(new AppError('Bạn không có quyền xóa công thức này', 403));
   }
 
+  const candidateUploadUrls = [
+    recipe.imageUrl,
+    ...(Array.isArray(recipe.steps) ? recipe.steps.map((step) => step.imageUrl) : []),
+  ].filter((url) => typeof url === 'string' && url.startsWith('/uploads/'));
+  const uniqueUploadUrls = [...new Set(candidateUploadUrls)];
+
   await Promise.all([
     Review.deleteMany({ recipe: recipe._id }),
     Favorite.deleteMany({ recipe: recipe._id }),
@@ -519,6 +526,18 @@ export const deleteRecipe = asyncHandler(async (req, res, next) => {
     recipe.deleteOne(),
   ]);
 
+  // Dọn ảnh cục bộ không còn công thức nào tham chiếu
+  await Promise.all(
+    uniqueUploadUrls.map(async (url) => {
+      const stillUsed = await Recipe.exists({
+        $or: [{ imageUrl: url }, { 'steps.imageUrl': url }],
+      });
+      if (!stillUsed) {
+        await removeLocalUploadByUrl(url);
+      }
+    })
+  );
+
   return res.status(200).json({
     success: true,
     message: 'Đã xóa công thức thành công',
diff --git a/server/src/controllers/uploadController.js b/server/src/controllers/uploadController.js
index 3e3b5f9..30f5b5e 100644
--- a/server/src/controllers/uploadController.js
+++ b/server/src/controllers/uploadController.js
@@ -1,17 +1,73 @@
 import AppError from '../utils/AppError.js';
 import asyncHandler from '../utils/asyncHandler.js';
+import {
+  ALLOWED_EXTENSIONS,
+  ALLOWED_IMAGE_TYPES,
+  ALLOWED_MIME_TYPES,
+  MAX_IMAGE_SIZE_BYTES,
+  MAX_IMAGE_SIZE_MB,
+  MAX_UPLOAD_FILES,
+  decodeOriginalName,
+} from '../middleware/uploadMiddleware.js';
+
+const formatFileSize = (bytes = 0) => {
+  if (bytes < 1024) return `${bytes} B`;
+  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
+  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
+};
+
+const buildUploadPayload = (file) => {
+  const mimeType = file.verifiedMimeType || file.mimetype;
+  return {
+    url: `/uploads/${file.filename}`,
+    filename: file.filename,
+    originalName: file.decodedOriginalName || decodeOriginalName(file.originalname),
+    mimeType,
+    format: ALLOWED_IMAGE_TYPES[mimeType]?.label || mimeType,
+    size: file.size,
+    sizeFormatted: formatFileSize(file.size),
+  };
+};
+
+export const getUploadConfig = (_req, res) => {
+  res.status(200).json({
+    success: true,
+    data: {
+      allowedMimeTypes: ALLOWED_MIME_TYPES,
+      allowedExtensions: ALLOWED_EXTENSIONS,
+      allowedLabels: ALLOWED_MIME_TYPES.map((mime) => ALLOWED_IMAGE_TYPES[mime].label),
+      maxFileSizeBytes: MAX_IMAGE_SIZE_BYTES,
+      maxFileSizeMB: MAX_IMAGE_SIZE_MB,
+      maxFiles: MAX_UPLOAD_FILES,
+    },
+  });
+};
 
 export const uploadImage = asyncHandler(async (req, res, next) => {
   if (!req.file) {
-    return next(new AppError('Vui lòng chọn tệp ảnh để tải lên', 400));
+    return next(new AppError('Vui lòng chọn tệp ảnh để tải lên (trường "image")', 400));
   }
 
   return res.status(201).json({
     success: true,
     message: 'Tải ảnh lên thành công',
+    data: buildUploadPayload(req.file),
+  });
+});
+
+export const uploadImages = asyncHandler(async (req, res, next) => {
+  if (!Array.isArray(req.files) || req.files.length === 0) {
+    return next(new AppError('Vui lòng chọn ít nhất 1 tệp ảnh để tải lên (trường "images")', 400));
+  }
+
+  const items = req.files.map(buildUploadPayload);
+
+  return res.status(201).json({
+    success: true,
+    message: `Đã tải lên ${items.length} ảnh thành công`,
     data: {
-      url: `/uploads/${req.file.filename}`,
-      filename: req.file.filename,
+      items,
+      count: items.length,
     },
   });
 });
diff --git a/server/src/middleware/errorMiddleware.js b/server/src/middleware/errorMiddleware.js
index cf52f4a..6399534 100644
--- a/server/src/middleware/errorMiddleware.js
+++ b/server/src/middleware/errorMiddleware.js
@@ -1,4 +1,5 @@
 import AppError from '../utils/AppError.js';
+import { MAX_IMAGE_SIZE_MB, MAX_UPLOAD_FILES } from './uploadMiddleware.js';
 
 export const notFoundHandler = (req, _res, next) => {
   next(new AppError(`Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`, 404));
@@ -36,11 +37,27 @@ export const errorHandler = (err, _req, res, _next) => {
     statusCode = 401;
     message = 'Phiên đăng nhập đã hết hạn';
   } else if (err.name === 'MulterError') {
-    statusCode = 400;
-    message =
-      err.code === 'LIMIT_FILE_SIZE'
-        ? 'Kích thước ảnh tối đa là 5MB'
-        : 'Lỗi khi tải tệp ảnh lên';
+    const multerMessages = {
+      LIMIT_FILE_SIZE: {
+        status: 413,
+        message: `Kích thước ảnh vượt quá giới hạn cho phép (tối đa ${MAX_IMAGE_SIZE_MB}MB)`,
+      },
+      LIMIT_FILE_COUNT: {
+        status: 400,
+        message: `Chỉ được tải lên tối đa ${MAX_UPLOAD_FILES} ảnh mỗi lần`,
+      },
+      LIMIT_UNEXPECTED_FILE: {
+        status: 400,
+        message: 'Tên trường hoặc số lượng tệp không hợp lệ (dùng trường "image" hoặc "images")',
+      },
+      MISSING_FIELD_NAME: {
+        status: 400,
+        message: 'Thiếu tên trường tệp tải lên',
+      },
+    };
+    const mapped = multerMessages[err.code];
+    statusCode = mapped?.status || 400;
+    message = mapped?.message || `Lỗi khi tải tệp ảnh lên (${err.code})`;
   }
 
   const responseBody = {
diff --git a/server/src/middleware/uploadMiddleware.js b/server/src/middleware/uploadMiddleware.js
index d04a487..533f3f4 100644
--- a/server/src/middleware/uploadMiddleware.js
+++ b/server/src/middleware/uploadMiddleware.js
@@ -1,41 +1,255 @@
-import multer from 'multer';
+import crypto from 'crypto';
+import fs from 'fs';
 import path from 'path';
 import { fileURLToPath } from 'url';
+import multer from 'multer';
 import AppError from '../utils/AppError.js';
+import { normalizeText } from '../utils/normalize.js';
 
 const __filename = fileURLToPath(import.meta.url);
 const __dirname = path.dirname(__filename);
-const uploadsDir = path.resolve(__dirname, '../../uploads');
 
-const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
+export const uploadsDir = path.resolve(__dirname, '../../uploads');
+
+// Đảm bảo thư mục lưu ảnh luôn tồn tại khi server khởi động
+fs.mkdirSync(uploadsDir, { recursive: true });
+
+const parsePositiveNumber = (raw, fallback) => {
+  const num = Number(raw);
+  return Number.isFinite(num) && num > 0 ? num : fallback;
+};
+
+export const MAX_IMAGE_SIZE_MB = parsePositiveNumber(process.env.MAX_IMAGE_SIZE_MB, 5);
+export const MAX_IMAGE_SIZE_BYTES = Math.round(MAX_IMAGE_SIZE_MB * 1024 * 1024);
+export const MAX_UPLOAD_FILES = Math.max(
+  1,
+  Math.floor(parsePositiveNumber(process.env.MAX_UPLOAD_FILES, 5))
+);
+
+// Không cho phép SVG vì SVG có thể chứa script độc hại (XSS)
+export const ALLOWED_IMAGE_TYPES = Object.freeze({
+  'image/jpeg': { extensions: ['.jpg', '.jpeg'], canonicalExt: '.jpg', label: 'JPG' },
+  'image/png': { extensions: ['.png'], canonicalExt: '.png', label: 'PNG' },
+  'image/webp': { extensions: ['.webp'], canonicalExt: '.webp', label: 'WEBP' },
+  'image/gif': { extensions: ['.gif'], canonicalExt: '.gif', label: 'GIF' },
+});
+
+export const ALLOWED_MIME_TYPES = Object.keys(ALLOWED_IMAGE_TYPES);
+export const ALLOWED_EXTENSIONS = Object.values(ALLOWED_IMAGE_TYPES).flatMap(
+  (entry) => entry.extensions
+);
+
+// Khắc phục lỗi mã hóa UTF-8 tiếng Việt của Busboy/Multer (mặc định đọc tên file theo latin1)
+export const decodeOriginalName = (rawName = '') => {
+  const str = String(rawName || '');
+  if (!str || !/[\u0080-\u00ff]/.test(str)) return str;
+  const decoded = Buffer.from(str, 'latin1').toString('utf8');
+  return decoded.includes('\ufffd') ? str : decoded;
+};
+
+const buildSafeFilename = (originalName, ext) => {
+  const decodedName = decodeOriginalName(originalName);
+  const rawBase = path.basename(decodedName || 'image', path.extname(decodedName || ''));
+  const normalizedBase = normalizeText(rawBase)
+    .replace(/[^a-z0-9_-]+/g, '-')
+    .replace(/^-+|-+$/g, '')
+    .slice(0, 30);
+  const safeBase = normalizedBase || 'dish';
+  const uniqueId = crypto.randomUUID().slice(0, 12);
+  return `${safeBase}-${Date.now()}-${uniqueId}${ext}`;
+};
 
 const storage = multer.diskStorage({
   destination: (_req, _file, cb) => {
+    fs.mkdirSync(uploadsDir, { recursive: true });
     cb(null, uploadsDir);
   },
   filename: (_req, file, cb) => {
-    const ext = path.extname(file.originalname).toLowerCase();
-    const safeBase = path
-      .basename(file.originalname, ext)
-      .replace(/[^a-zA-Z0-9_-]/g, '')
-      .slice(0, 30) || 'image';
-    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
-    cb(null, `${safeBase}-${unique}${ext}`);
+    const ext = path.extname(file.originalname || '').toLowerCase();
+    const typeInfo = ALLOWED_IMAGE_TYPES[file.mimetype];
+    const safeExt = typeInfo?.extensions.includes(ext) ? ext : typeInfo?.canonicalExt || '.jpg';
+    cb(null, buildSafeFilename(file.originalname, safeExt));
   },
 });
 
 const fileFilter = (_req, file, cb) => {
-  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
-    return cb(new AppError('Chỉ chấp nhận ảnh định dạng JPG, PNG, WEBP hoặc GIF', 400));
+  const mimeType = String(file.mimetype || '').toLowerCase();
+  const typeInfo = ALLOWED_IMAGE_TYPES[mimeType];
+
+  if (!typeInfo) {
+    return cb(
+      new AppError(
+        `Định dạng "${mimeType || 'không xác định'}" không được hỗ trợ. Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF`,
+        415
+      )
+    );
+  }
+
+  const ext = path.extname(file.originalname || '').toLowerCase();
+  if (!ext || !typeInfo.extensions.includes(ext)) {
+    return cb(
+      new AppError(
+        `Phần mở rộng tệp "${ext || '(không có)'}" không khớp với định dạng ${typeInfo.label}. Vui lòng tải ảnh đúng định dạng JPG, PNG, WEBP hoặc GIF`,
+        415
+      )
+    );
   }
+
   return cb(null, true);
 };
 
+// Kiểm tra magic bytes (chữ ký nhị phân đầu file) để chống giả mạo extension / Content-Type
+export const detectImageMimeFromBuffer = (buffer) => {
+  if (!buffer || buffer.length < 12) return null;
+
+  // JPEG: FF D8 FF
+  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
+    return 'image/jpeg';
+  }
+
+  // PNG: 89 50 4E 47 0D 0A 1A 0A
+  if (
+    buffer[0] === 0x89 &&
+    buffer[1] === 0x50 &&
+    buffer[2] === 0x4e &&
+    buffer[3] === 0x47 &&
+    buffer[4] === 0x0d &&
+    buffer[5] === 0x0a &&
+    buffer[6] === 0x1a &&
+    buffer[7] === 0x0a
+  ) {
+    return 'image/png';
+  }
+
+  // GIF: GIF87a hoặc GIF89a
+  const gifHeader = buffer.subarray(0, 6).toString('ascii');
+  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
+    return 'image/gif';
+  }
+
+  // WEBP: RIFF....WEBP
+  const riffHeader = buffer.subarray(0, 4).toString('ascii');
+  const webpHeader = buffer.subarray(8, 12).toString('ascii');
+  if (riffHeader === 'RIFF' && webpHeader === 'WEBP') {
+    return 'image/webp';
+  }
+
+  return null;
+};
+
+export const removeFileSafely = async (filePath) => {
+  if (!filePath) return false;
+  const resolved = path.resolve(filePath);
+  const safePrefix = uploadsDir.endsWith(path.sep) ? uploadsDir : `${uploadsDir}${path.sep}`;
+  if (!resolved.startsWith(safePrefix)) {
+    return false;
+  }
+  try {
+    await fs.promises.unlink(resolved);
+    return true;
+  } catch (err) {
+    if (err.code !== 'ENOENT') {
+      console.error('Không thể xóa tệp tải lên:', err.message);
+    }
+    return false;
+  }
+};
+
+export const removeLocalUploadByUrl = async (url) => {
+  if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) {
+    return false;
+  }
+  const filename = path.basename(url);
+  if (!filename || filename === '.' || filename === '..' || filename === '.gitkeep') {
+    return false;
+  }
+  return removeFileSafely(path.join(uploadsDir, filename));
+};
+
+const cleanupFiles = async (files) => {
+  await Promise.all((files || []).map((file) => removeFileSafely(file.path)));
+};
+
+const readFileHeader = async (filePath, length = 16) => {
+  const handle = await fs.promises.open(filePath, 'r');
+  try {
+    const buffer = Buffer.alloc(length);
+    const { bytesRead } = await handle.read(buffer, 0, length, 0);
+    return buffer.subarray(0, bytesRead);
+  } finally {
+    await handle.close();
+  }
+};
+
+// Middleware hậu kiểm: xác minh file không rỗng, dung lượng và chữ ký nhị phân thật trên server
+export const verifyUploadedImages = async (req, _res, next) => {
+  const files = req.file ? [req.file] : Array.isArray(req.files) ? req.files : [];
+  if (files.length === 0) {
+    return next();
+  }
+
+  try {
+    for (const file of files) {
+      if (!file.size || file.size <= 0) {
+        await cleanupFiles(files);
+        return next(new AppError('Tệp ảnh rỗng (0 byte), vui lòng chọn ảnh hợp lệ', 400));
+      }
+
+      if (file.size > MAX_IMAGE_SIZE_BYTES) {
+        await cleanupFiles(files);
+        return next(
+          new AppError(
+            `Kích thước ảnh vượt quá giới hạn cho phép (tối đa ${MAX_IMAGE_SIZE_MB}MB)`,
+            413
+          )
+        );
+      }
+
+      const header = await readFileHeader(file.path, 16);
+      const detectedMime = detectImageMimeFromBuffer(header);
+      const declaredMime = String(file.mimetype || '').toLowerCase();
+      const displayName = decodeOriginalName(file.originalname);
+
+      if (!detectedMime || !ALLOWED_IMAGE_TYPES[detectedMime]) {
+        await cleanupFiles(files);
+        return next(
+          new AppError(
+            `Nội dung tệp "${displayName}" không phải ảnh hợp lệ (JPG, PNG, WEBP hoặc GIF)`,
+            415
+          )
+        );
+      }
+
+      if (detectedMime !== declaredMime) {
+        await cleanupFiles(files);
+        const realLabel = ALLOWED_IMAGE_TYPES[detectedMime].label;
+        const declaredLabel = ALLOWED_IMAGE_TYPES[declaredMime]?.label || declaredMime;
+        return next(
+          new AppError(
+            `Định dạng thực tế của tệp "${displayName}" (${realLabel}) không khớp với phần mở rộng/loại tệp khai báo (${declaredLabel})`,
+            415
+          )
+        );
+      }
+
+      // Gắn mime thực và tên gốc UTF-8 đã chuẩn hóa cho controller sử dụng
+      file.verifiedMimeType = detectedMime;
+      file.decodedOriginalName = decodeOriginalName(file.originalname);
+    }
+
+    return next();
+  } catch (err) {
+    await cleanupFiles(files);
+    return next(err);
+  }
+};
+
 const upload = multer({
   storage,
   fileFilter,
   limits: {
-    fileSize: 5 * 1024 * 1024, // 5MB
+    fileSize: MAX_IMAGE_SIZE_BYTES,
+    files: MAX_UPLOAD_FILES,
   },
 });
 
diff --git a/server/src/routes/recipeRoutes.js b/server/src/routes/recipeRoutes.js
index c1959b7..30bd59b 100644
--- a/server/src/routes/recipeRoutes.js
+++ b/server/src/routes/recipeRoutes.js
@@ -15,6 +15,13 @@ import { validateRequest } from '../middleware/validateMiddleware.js';
 
 const router = express.Router();
 
+const SAFE_IMAGE_URL_REGEX = /^(\/images\/|\/uploads\/|https?:\/\/)/i;
+
+const isSafeImageUrl = (value) => {
+  if (value === undefined || value === null || String(value).trim() === '') return true;
+  return SAFE_IMAGE_URL_REGEX.test(String(value).trim());
+};
+
 const recipeValidation = [
   body('title')
     .trim()
@@ -24,6 +31,10 @@ const recipeValidation = [
     .trim()
     .isLength({ min: 10, max: 600 })
     .withMessage('Mô tả ngắn phải từ 10 đến 600 ký tự'),
+  body('imageUrl')
+    .optional({ checkFalsy: true })
+    .custom(isSafeImageUrl)
+    .withMessage('Đường dẫn ảnh đại diện không hợp lệ (chỉ chấp nhận URL http/https hoặc ảnh đã tải lên)'),
   body('category').notEmpty().withMessage('Vui lòng chọn loại món'),
   body('prepTime')
     .isFloat({ min: 0, max: 1440 })
@@ -56,6 +67,10 @@ const recipeValidation = [
     .trim()
     .notEmpty()
     .withMessage('Nội dung bước làm không được để trống'),
+  body('steps.*.imageUrl')
+    .optional({ checkFalsy: true })
+    .custom(isSafeImageUrl)
+    .withMessage('Đường dẫn ảnh bước làm không hợp lệ (chỉ chấp nhận URL http/https hoặc ảnh đã tải lên)'),
 ];
 
 const reviewValidation = [
diff --git a/server/src/routes/uploadRoutes.js b/server/src/routes/uploadRoutes.js
index c35942f..6316474 100644
--- a/server/src/routes/uploadRoutes.js
+++ b/server/src/routes/uploadRoutes.js
@@ -1,10 +1,30 @@
 import express from 'express';
-import upload from '../middleware/uploadMiddleware.js';
+import upload, {
+  MAX_UPLOAD_FILES,
+  verifyUploadedImages,
+} from '../middleware/uploadMiddleware.js';
 import { protect } from '../middleware/authMiddleware.js';
-import { uploadImage } from '../controllers/uploadController.js';
+import {
+  getUploadConfig,
+  uploadImage,
+  uploadImages,
+} from '../controllers/uploadController.js';
 
 const router = express.Router();
 
-router.post('/', protect, upload.single('image'), uploadImage);
+// Trả về quy tắc kiểm tra định dạng & dung lượng ảnh của server
+router.get('/config', getUploadConfig);
+
+// Upload 1 ảnh (ảnh đại diện món ăn hoặc ảnh từng bước làm)
+router.post('/', protect, upload.single('image'), verifyUploadedImages, uploadImage);
+
+// Upload nhiều ảnh cùng lúc (tối đa MAX_UPLOAD_FILES ảnh/lần)
+router.post(
+  '/multiple',
+  protect,
+  upload.array('images', MAX_UPLOAD_FILES),
+  verifyUploadedImages,
+  uploadImages
+);
 
 export default router;
```
