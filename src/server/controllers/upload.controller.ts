import { Request, Response, NextFunction } from 'express';
import { CloudinaryService } from '../services/cloudinary.service';
import { sendSuccess, sendError } from '../utils/response';

export class UploadController {
  static async uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
      const { file, folder } = req.body;
      if (!file) {
        return sendError(res, 'File data (base64 string or URL) is required', 400);
      }
      const result = await CloudinaryService.upload(file, folder || 'woven_banaras');
      return sendSuccess(res, result, 'Image uploaded successfully to Cloudinary');
    } catch (error) {
      next(error);
    }
  }

  static async deleteImage(req: Request, res: Response, next: NextFunction) {
    try {
      const { public_id, url } = req.body;
      const target = public_id || url;
      if (!target) {
        return sendError(res, 'public_id or url is required', 400);
      }
      const result = await CloudinaryService.delete(target);
      return sendSuccess(res, result, 'Image deleted successfully from Cloudinary');
    } catch (error) {
      next(error);
    }
  }
}
