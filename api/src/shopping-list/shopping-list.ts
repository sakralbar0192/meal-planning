export type ShoppingListItemKind = 'aggregated'

export type ShoppingListItem = {
  id: string
  kind: ShoppingListItemKind
  name: string
  amount: string
  checked: boolean
}

export type ShoppingList = {
  from: string
  to: string
  items: ShoppingListItem[]
}

export type ShoppingListCheckDraft = {
  checked: boolean
}
