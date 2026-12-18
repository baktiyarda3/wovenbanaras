import { Router } from 'express';
import { UploadController } from '../controllers/upload.controller';

const router = Router();

router.post('/', UploadController.uploadImage);
router.post('/delete', UploadController.deleteImage);

export default router;
