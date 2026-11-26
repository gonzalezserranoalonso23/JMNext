// @ts-nocheck
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle
} from '@/components/atoms/dialog'
import { Button } from '@/components/atoms/button'
import { Input } from '@/components/atoms/input'
import { Label } from '@/components/atoms/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem
} from '@/components/atoms/select'
import { useFormik } from 'formik'
import { validateProduct } from '@/helpers/validations'
import { useGetCategories } from '@/features/categories.features'
import { useGetSuppliers } from '@/features/suppliers.features'

const ModalProducts = ({
  product,
  modalShow,
  handleClose,
  action,
  type,
  setUpdate
}) => {
  const { data: categories, isLoading: loadingCategories } = useGetCategories()
  const { data: suppliers, isLoading: loadingSuppliers } = useGetSuppliers()

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      productName: product?.productName || '',
      productDescription: product?.productDescription || '',
      purchasePrice: product?.purchasePrice || '',
      productPrice: product?.productPrice || '',
      minimumProductStock: product?.minimumProductStock ?? '',
      productStock:
        product?.productStock != null
          ? Number(Number(product.productStock).toFixed(3))
          : '',
      supplier: product?.supplier?._id || product?.supplier || '',
      category: product?.category?._id || product?.category || ''
    },
    validate: validateProduct,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: (values) => {
      action.mutate(
        !product?._id ? values : { id: product?._id, body: values },
        { onSuccess: handleCloseUpdate }
      )
    }
  })

  const handleCloseUpdate = () => {
    formik.resetForm()
    setUpdate(false)
    handleClose()
  }

  return (
    <Dialog
      open={modalShow}
      onOpenChange={(open) => !open && handleCloseUpdate()}
    >
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{type} producto</DialogTitle>
        </DialogHeader>
        <form
          autoComplete="off"
          onSubmit={formik.handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <DialogBody>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="productName">Nombre</Label>
                <Input
                  {...formik.getFieldProps('productName')}
                  id="productName"
                  type="text"
                  name="productName"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="productDescription">Descripción</Label>
                <Input
                  {...formik.getFieldProps('productDescription')}
                  id="productDescription"
                  type="text"
                  name="productDescription"
                />
              </div>
              <div className="contents">
                <div>
                  <Label htmlFor="purchasePrice">Precio de compra</Label>
                  <Input
                    {...formik.getFieldProps('purchasePrice')}
                    id="purchasePrice"
                    type="number"
                    name="purchasePrice"
                    min="0"
                    step="0.001"
                  />
                </div>
                <div>
                  <Label htmlFor="productPrice">Precio de venta</Label>
                  <Input
                    {...formik.getFieldProps('productPrice')}
                    id="productPrice"
                    type="number"
                    name="productPrice"
                    min="0"
                    step="0.001"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="minimumProductStock">Stock mínimo</Label>
                <Input
                  {...formik.getFieldProps('minimumProductStock')}
                  id="minimumProductStock"
                  type="number"
                  name="minimumProductStock"
                  min="0"
                  step="0.001"
                />
              </div>
              <div>
                <Label htmlFor="productStock">Stock actual</Label>
                <Input
                  {...formik.getFieldProps('productStock')}
                  id="productStock"
                  type="number"
                  name="productStock"
                  min="0"
                  step="0.001"
                />
              </div>
              <div>
                <Label htmlFor="supplier">Proveedor</Label>
                <Select
                  value={formik.values.supplier || undefined}
                  onValueChange={(value) =>
                    formik.setFieldValue('supplier', value)
                  }
                >
                  <SelectTrigger id="supplier" disabled={loadingSuppliers}>
                    <SelectValue
                      placeholder={
                        loadingSuppliers
                          ? 'Cargando proveedores...'
                          : 'Selecciona el proveedor'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers?.map((s) => (
                      <SelectItem key={s?._id} value={s?._id}>
                        {s?.suppliersName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="category">Categoría</Label>
                <Select
                  value={formik.values.category || undefined}
                  onValueChange={(value) =>
                    formik.setFieldValue('category', value)
                  }
                >
                  <SelectTrigger id="category" disabled={loadingCategories}>
                    <SelectValue
                      placeholder={
                        loadingCategories
                          ? 'Cargando categorías...'
                          : 'Selecciona la categoría'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((c) => (
                      <SelectItem key={c?._id} value={c?._id}>
                        {c?.categories}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCloseUpdate}>
              Cerrar
            </Button>
            <Button type="submit">{type} producto</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ModalProducts
// @ts-nocheck
