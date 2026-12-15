export const USERS = [
  { name: 'Owner Admin', role: 'Owner', email: 'owner@parkflow.rw', phone: '0788000001' },
  { name: 'Manager Eric', role: 'Manager', email: 'manager@parkflow.rw', phone: '0788000002' },
  { name: 'Nadia UMUHIRE', role: 'Parking attendant', key: 'Attendant', email: 'nadia@parkflow.rw', phone: '0788000003' },
  { name: 'Cashier Jane', role: 'Cashier', email: 'cashier@parkflow.rw', phone: '0788000004' }
]
export const PASSWORD = 'Park@1234'
export const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '▦', roles: ['Owner', 'Manager', 'Attendant', 'Cashier'] },
  { id: 'register', label: 'Register vehicle', icon: '＋', roles: ['Owner', 'Manager', 'Attendant', 'Cashier'] },
  { id: 'parking', label: 'Vehicle management', icon: '▤', roles: ['Owner', 'Manager', 'Attendant', 'Cashier'] },
  { id: 'records', label: 'Vehicle records', icon: '☰', roles: ['Owner', 'Manager', 'Attendant', 'Cashier'] },
  { id: 'exit', label: 'Process exit', icon: '⇥', roles: ['Owner', 'Manager', 'Attendant', 'Cashier'] },
  { id: 'reports', label: 'Reports', icon: '◔', roles: ['Owner', 'Manager'] }
]
export const TYPES = ['Sedan', 'SUV', 'Pickup', 'VMW', 'Van', 'Motorcycle']
export const SLOTS = ['A', 'B'].flatMap((l) => Array.from({ length: 12 }, (_, i) => ({ id: `${l}-${String(i + 1).padStart(2, '0')}`, level: l })))
const ago = (m) => new Date(Date.now() - m * 60000).toISOString()
const S = (n, plate, type, owner, slot, m, ex) => ({ id: n, ref: `PF-${1000 + n}`, plate, type, owner, phone: '+250 788 806 976', slot, entry: ago(m), exit: ex ? ago(ex) : null, status: ex ? 'Exited' : 'Parked', photo: null })
export const INITIAL = [
  S(1, 'RDA 381M', 'SUV', 'Samuel KARAMBE', 'A-01', 160), S(2, 'RDC 602F', 'VMW', 'Carine KIRITONDA', 'A-03', 220), S(3, 'RDF 142C', 'Toyota', 'Jean UWASE', 'A-04', 190),
  S(4, 'RDL 204P', 'VMW', 'Aline MUKAMANA', 'A-06', 140), S(5, 'RDJ 950H', 'Sedan', 'Eric NSHIMIYE', 'A-07', 300), S(6, 'RDK 518N', 'Sedan', 'Jordan Lee', 'A-10', 95),
  S(7, 'RDM 412T', 'Pickup', 'Claude HABIMANA', 'A-12', 80), S(8, 'RDN 770B', 'SUV', 'Peace INGABIRE', 'B-01', 70), S(9, 'RDP 221D', 'Sedan', 'Noah KAMANZI', 'B-03', 65),
  S(10, 'RDQ 118E', 'Van', 'Diane UWIMANA', 'B-04', 60), S(11, 'RDR 905G', 'SUV', 'Patrick MUGISHA', 'B-06', 55), S(12, 'RDS 330H', 'Sedan', 'Grace UMUTONI', 'B-07', 50),
  S(13, 'RDT 641J', 'Pickup', 'Yves NIYONZIMA', 'B-09', 40), S(14, 'RDU 072K', 'Sedan', 'Olive IRAKOZE', 'B-10', 30), S(15, 'RDV 553L', 'SUV', 'Eric TUYISENGE', 'B-12', 20),
  S(16, 'RDW 214M', 'Van', 'Aimable HAKIZA', 'A-02', 1500, 1400), S(17, 'RDX 887N', 'Sedan', 'Sandra MUKESHIMANA', 'B-02', 1700, 1620), S(18, 'RDY 109P', 'SUV', 'Didier BIZIMANA', 'A-05', 400, 330)
]
