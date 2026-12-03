import DailyInformation from '../models/dailyInformation.model'

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

const getDailyInformationChart = async (req, res) => {
  const from = String(req.query?.from || '').trim()
  const to = String(req.query?.to || '').trim()

  if (!ISO_DAY.test(from) || !ISO_DAY.test(to) || from > to) {
    return res.status(400).json({
      message: 'El rango de fechas de la gráfica no es válido'
    })
  }

  try {
    const data = await DailyInformation.find({
      date: { $gte: from, $lte: to }
    })
      .sort({ date: 1 })
      .lean()

    return res.status(200).json(data)
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      message: 'Hubo un error al cargar las ventas de la gráfica'
    })
  }
}

export default getDailyInformationChart
