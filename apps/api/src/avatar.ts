import { UnprocessableEntityException } from '@nestjs/common';
import sharp from 'sharp';

// Bound the decoder across all frames, then re-encode without the original metadata.
export async function encodeAvatar(input: Buffer) {
    try {
        const image = sharp(input, { animated: true, limitInputPixels: 20_000_000, failOn: 'warning' });
        const { format, width, height, pageHeight, pages = 1 } = await image.metadata();
        const frameHeight = pageHeight ?? height;
        if (
            !['jpeg', 'png', 'webp', 'gif'].includes(format) ||
            width > 4096 ||
            frameHeight > 4096 ||
            pages > 160 ||
            width * frameHeight * pages > 20_000_000
        )
            throw Error();
        if (pages === 1) image.autoOrient();
        const data = await image.resize(192, 192, { fit: 'cover' }).webp({ quality: 85, effort: 2 }).toBuffer();
        const still = pages > 1 ? await sharp(data, { pages: 1 }).webp().toBuffer() : null;
        return { image: data, still };
    } catch {
        throw new UnprocessableEntityException();
    }
}
