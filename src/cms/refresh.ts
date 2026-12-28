import "server-only"
import { revalidateTag, updateTag } from "next/cache"
import { after } from "next/server"
import { CMS_TAG } from "@/cms/content"

// Every save in the editor ends here: from now on each page shows the new text.
//
// A page that was being put together while the save was under way has the old
// text, but is kept as if it were new, and it would stay old until the next
// save. So the cache is emptied once more when any such page is finished.
const FINISHED = 5000

export function refreshSite() {
  updateTag(CMS_TAG)
  after(async () => {
    await new Promise((done) => setTimeout(done, FINISHED))
    revalidateTag(CMS_TAG, { expire: 0 })
  })
}
