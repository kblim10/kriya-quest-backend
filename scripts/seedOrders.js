require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');

const seedOrders = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get users
    const customer = await User.findOne({ role: 'customer' });
    const craftsman = await User.findOne({ role: 'craftsman' });
    
    if (!customer) {
      console.log('❌ Customer not found. Please create a customer account first.');
      process.exit(1);
    }

    if (!craftsman) {
      console.log('❌ Craftsman not found. Please create a craftsman account first.');
      process.exit(1);
    }

    // Get products from craftsman
    const products = await Product.find({ artisan: craftsman._id, status: 'active' });
    
    if (products.length === 0) {
      console.log('❌ No active products found. Creating sample products...');
      
      // Create sample products
      const sampleProducts = await Product.create([
        {
          name: 'Tas Anyaman Bambu Premium',
          price: 150000,
          stock: 20,
          description: 'Tas anyaman bambu handmade dengan motif tradisional Lampung',
          category: 'Anyaman',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          artisan: craftsman._id,
          status: 'active'
        },
        {
          name: 'Keramik Hias Lampung',
          price: 85000,
          stock: 15,
          description: 'Keramik hias dengan ukiran khas budaya Lampung',
          category: 'Keramik & Gerabah',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          artisan: craftsman._id,
          status: 'active'
        },
        {
          name: 'Siger Miniatur',
          price: 200000,
          stock: 10,
          description: 'Miniatur Siger (mahkota) khas Lampung dari kuningan',
          category: 'Kerajinan Tangan',
          imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          artisan: craftsman._id,
          status: 'active'
        }
      ]);
      
      products.push(...sampleProducts);
      console.log(`✅ Created ${sampleProducts.length} sample products`);
    }

    // Clear existing orders (optional)
    await Order.deleteMany({});
    console.log('🗑️  Cleared existing orders');

    // Create sample orders with various statuses
    const sampleOrders = [
      // Order 1: Waiting Confirmation (dari game, belum pilih metode kirim)
      {
        orderId: 'ORD-00001',
        buyer: customer._id,
        products: [
          {
            product: products[0]._id,
            quantity: 2,
            price: products[0].price,
            productSnapshot: {
              name: products[0].name,
              imageUrl: products[0].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          }
        ],
        totalAmount: products[0].price * 2,
        status: 'waiting_confirmation',
        paymentMethod: 'game_coin',
        paymentStatus: 'paid',
        customerNotes: 'Mohon dikemas dengan bubble wrap',
        timeline: [{
          status: 'waiting_confirmation',
          date: new Date(),
          notes: 'Order created from game, waiting for shipping method confirmation'
        }]
      },

      // Order 2: Waiting Confirmation (baru dari game)
      {
        orderId: 'ORD-00002',
        buyer: customer._id,
        products: [
          {
            product: products[1]._id,
            quantity: 1,
            price: products[1].price,
            productSnapshot: {
              name: products[1].name,
              imageUrl: products[1].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          }
        ],
        totalAmount: products[1].price,
        status: 'waiting_confirmation',
        paymentMethod: 'game_coin',
        paymentStatus: 'paid',
        paymentData: {
          transactionId: 'GAME-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          paymentType: 'game_coin',
          paidAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 jam lalu
        },
        timeline: [
          {
            status: 'waiting_confirmation',
            date: new Date(Date.now() - 2 * 60 * 60 * 1000),
            notes: 'Order created from game, paid with game coin, waiting customer to choose shipping method'
          }
        ]
      },

      // Order 3: Processing
      {
        orderId: 'ORD-00003',
        buyer: customer._id,
        products: [
          {
            product: products[0]._id,
            quantity: 1,
            price: products[0].price,
            productSnapshot: {
              name: products[0].name,
              imageUrl: products[0].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          },
          {
            product: products[2]._id,
            quantity: 1,
            price: products[2].price,
            productSnapshot: {
              name: products[2].name,
              imageUrl: products[2].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          }
        ],
        totalAmount: products[0].price + products[2].price,
        status: 'processing',
        shippingMethod: 'courier',
        shippingAddress: {
          recipientName: customer.name,
          phone: customer.phoneNumber || '081234567890',
          fullAddress: 'Jl. Raden Intan No. 123',
          district: 'Tanjung Karang Pusat',
          city: 'Bandar Lampung',
          province: 'Lampung',
          postalCode: '35214',
          notes: 'Dekat kampus'
        },
        courierName: 'JNE',
        paymentMethod: 'midtrans',
        paymentStatus: 'paid',
        paymentData: {
          transactionId: 'TRX-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          paymentType: 'gopay',
          paidAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 hari lalu
        },
        craftsmanNotes: 'Sedang dikemas dengan hati-hati',
        timeline: [
          {
            status: 'waiting_payment',
            date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            notes: 'Order created'
          },
          {
            status: 'waiting_confirmation',
            date: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000),
            notes: 'Payment received'
          },
          {
            status: 'pending',
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            notes: 'Customer confirmed delivery method'
          },
          {
            status: 'processing',
            date: new Date(Date.now() - 12 * 60 * 60 * 1000),
            notes: 'Craftsman is packing the order',
            updatedBy: craftsman._id
          }
        ]
      },

      // Order 4: Shipped
      {
        orderId: 'ORD-00004',
        buyer: customer._id,
        products: [
          {
            product: products[2]._id,
            quantity: 2,
            price: products[2].price,
            productSnapshot: {
              name: products[2].name,
              imageUrl: products[2].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          }
        ],
        totalAmount: products[2].price * 2,
        status: 'shipped',
        shippingMethod: 'courier',
        shippingAddress: {
          recipientName: customer.name,
          phone: customer.phoneNumber || '081234567890',
          fullAddress: 'Jl. Zainal Abidin Pagar Alam No. 456',
          district: 'Kedaton',
          city: 'Bandar Lampung',
          province: 'Lampung',
          postalCode: '35141'
        },
        courierName: 'JNT',
        resiNumber: 'JT' + Math.random().toString().substr(2, 12),
        paymentMethod: 'midtrans',
        paymentStatus: 'paid',
        paymentData: {
          transactionId: 'TRX-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          paymentType: 'credit_card',
          paidAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        },
        timeline: [
          {
            status: 'waiting_payment',
            date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            notes: 'Order created'
          },
          {
            status: 'waiting_confirmation',
            date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
            notes: 'Payment received'
          },
          {
            status: 'pending',
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            notes: 'Customer confirmed'
          },
          {
            status: 'processing',
            date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            notes: 'Packing order',
            updatedBy: craftsman._id
          },
          {
            status: 'shipped',
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            notes: 'Package shipped via JNT',
            updatedBy: craftsman._id
          }
        ]
      },

      // Order 5: Ready for Pickup
      {
        orderId: 'ORD-00005',
        buyer: customer._id,
        products: [
          {
            product: products[1]._id,
            quantity: 3,
            price: products[1].price,
            productSnapshot: {
              name: products[1].name,
              imageUrl: products[1].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          }
        ],
        totalAmount: products[1].price * 3,
        status: 'ready_for_pickup',
        shippingMethod: 'pickup',
        paymentMethod: 'midtrans',
        paymentStatus: 'paid',
        paymentData: {
          transactionId: 'TRX-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          paymentType: 'qris',
          paidAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        customerNotes: 'Akan diambil besok sore',
        craftsmanNotes: 'Pesanan sudah siap di toko',
        timeline: [
          {
            status: 'waiting_payment',
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            notes: 'Order created'
          },
          {
            status: 'waiting_confirmation',
            date: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000),
            notes: 'Payment received'
          },
          {
            status: 'pending',
            date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            notes: 'Customer chose pickup method'
          },
          {
            status: 'processing',
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            notes: 'Preparing order',
            updatedBy: craftsman._id
          },
          {
            status: 'ready_for_pickup',
            date: new Date(Date.now() - 6 * 60 * 60 * 1000),
            notes: 'Order ready for pickup at store',
            updatedBy: craftsman._id
          }
        ]
      },

      // Order 6: Completed
      {
        orderId: 'ORD-00006',
        buyer: customer._id,
        products: [
          {
            product: products[0]._id,
            quantity: 1,
            price: products[0].price,
            productSnapshot: {
              name: products[0].name,
              imageUrl: products[0].imageUrl,
              artisan: craftsman._id,
              artisanName: craftsman.storeName || craftsman.name
            }
          }
        ],
        totalAmount: products[0].price,
        status: 'completed',
        shippingMethod: 'courier',
        shippingAddress: {
          recipientName: customer.name,
          phone: customer.phoneNumber || '081234567890',
          fullAddress: 'Jl. Teuku Umar No. 789',
          district: 'Enggal',
          city: 'Bandar Lampung',
          province: 'Lampung',
          postalCode: '35213'
        },
        courierName: 'SiCepat',
        resiNumber: 'SC' + Math.random().toString().substr(2, 12),
        paymentMethod: 'midtrans',
        paymentStatus: 'paid',
        paymentData: {
          transactionId: 'TRX-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
          paymentType: 'bank_transfer',
          paidAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        },
        timeline: [
          {
            status: 'waiting_payment',
            date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
            notes: 'Order created'
          },
          {
            status: 'waiting_confirmation',
            date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            notes: 'Payment received'
          },
          {
            status: 'pending',
            date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
            notes: 'Customer confirmed'
          },
          {
            status: 'processing',
            date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            notes: 'Packing order',
            updatedBy: craftsman._id
          },
          {
            status: 'shipped',
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            notes: 'Package shipped',
            updatedBy: craftsman._id
          },
          {
            status: 'completed',
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            notes: 'Package delivered successfully'
          }
        ]
      }
    ];

    // Insert orders one by one to trigger pre-save hooks
    const orders = [];
    for (const orderData of sampleOrders) {
      const order = await Order.create(orderData);
      orders.push(order);
    }
    
    console.log(`\n✅ Successfully created ${orders.length} sample orders:`);
    console.log('─────────────────────────────────────────────────────');
    orders.forEach(order => {
      console.log(`📦 ${order.orderId} - ${order.status} - Rp ${order.totalAmount.toLocaleString('id-ID')}`);
    });
    console.log('─────────────────────────────────────────────────────');
    console.log(`\n👤 Customer: ${customer.name} (${customer.email})`);
    console.log(`👨‍🎨 Craftsman: ${craftsman.storeName || craftsman.name} (${craftsman.email})`);
    console.log('\n✨ Done! You can now view orders in the dashboard.');

  } catch (error) {
    console.error('❌ Error seeding orders:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
};

// Run the seed function
seedOrders();
