// FR-08 | AT-13 | Approved acceptance e9391946a373bd09a6d1de4caa7ea63b2830ac01.
// UML: Item.image, Merchant Catalog. Browser placeholder behavior is additionally tested in frontend/test.
import { AcceptanceSystem, accepted, refused, itemInput } from './support';
import { imageUpload } from './images';

describe('AT-13 FR-08 JPEG and PNG upload boundaries', () => {
  const system = new AcceptanceSystem();
  beforeAll(() => system.start());
  beforeEach(() => system.reset());
  afterAll(() => system.stop());

  for (const mediaType of ['image/jpeg', 'image/png'] as const) {
    for (const size of [5242879, 5242880, 5242881]) {
      it(`${mediaType} ${size} bytes ${size <= 5242880 ? 'is accepted' : 'is rejected'}`, async () => {
        const merchant = await system.merchant();
        const id = await system.item(merchant.agent);
        const result = await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), image: imageUpload(mediaType, size) });
        if (size <= 5242880) {
          accepted(result);
          expect((await system.db.item.findUniqueOrThrow({ where: { id } })).image).toBeTruthy();
        } else {
          refused(result);
          expect((await system.db.item.findUniqueOrThrow({ where: { id } })).image).toBeNull();
        }
      });
    }
  }

  it('AT-13 FR-08 replaces one image, rejects GIF and removes the saved image', async () => {
    const merchant = await system.merchant();
    const id = await system.item(merchant.agent);
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), image: imageUpload('image/jpeg') }));
    const first = (await system.db.item.findUniqueOrThrow({ where: { id } })).image;
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), image: imageUpload('image/png') }));
    const second = (await system.db.item.findUniqueOrThrow({ where: { id } })).image;
    expect(second).toBeTruthy(); expect(second).not.toBe(first);
    refused(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), image: { mediaType: 'image/gif', base64Data: Buffer.from('GIF89a').toString('base64') } }));
    expect((await system.db.item.findUniqueOrThrow({ where: { id } })).image).toBe(second);
    accepted(await merchant.agent.put(`/api/merchant/catalog/items/${id}`).send({ ...itemInput(), image: null }));
    expect((await system.db.item.findUniqueOrThrow({ where: { id } })).image).toBeNull();
  });
});
