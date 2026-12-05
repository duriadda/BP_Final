import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type CollectionReference,
  type Firestore,
} from 'firebase/firestore'
import type { Category, CategoryDraft } from '@/domain/category'
import type { CategoryRepository, Unsubscribe } from '@/repositories/CategoryRepository'
import { toCategory, toNewDocument } from './categoryMapper'

/**
 * CategoryRepository의 Firestore 구현.
 * 데이터 경로: users/{uid}/categories/{categoryId}
 */
export class FirestoreCategoryRepository implements CategoryRepository {
  private readonly collectionRef: CollectionReference

  constructor(
    private readonly db: Firestore,
    uid: string,
  ) {
    this.collectionRef = collection(db, 'users', uid, 'categories')
  }

  subscribe(onChange: (categories: Category[]) => void, onError: (error: unknown) => void): Unsubscribe {
    return onSnapshot(
      query(this.collectionRef, orderBy('createdAt')),
      (snapshot) => onChange(snapshot.docs.map((d) => toCategory(d.id, d.data()))),
      onError,
    )
  }

  async create(draft: CategoryDraft): Promise<void> {
    await addDoc(this.collectionRef, toNewDocument(draft))
  }

  async createMany(drafts: readonly CategoryDraft[]): Promise<void> {
    const batch = writeBatch(this.db)
    for (const draft of drafts) {
      batch.set(doc(this.collectionRef), toNewDocument(draft))
    }
    await batch.commit()
  }

  async update(id: string, changes: Pick<CategoryDraft, 'name' | 'budget'>): Promise<void> {
    await updateDoc(doc(this.collectionRef, id), { ...changes, updatedAt: serverTimestamp() })
  }

  async setArchived(id: string, archived: boolean): Promise<void> {
    await updateDoc(doc(this.collectionRef, id), { archived, updatedAt: serverTimestamp() })
  }
}
