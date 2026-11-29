// ============ EDENCELL — JS PORT ============
// The official Edencore Neuro-Symbolic architecture.
// A small, auditable neural network trained live on the device.
// ============================================

class Edencell {
    constructor(nIn, nHid, nOut, learningRate = 0.6) {
        this.nIn = nIn;
        this.nHid = nHid;
        this.nOut = nOut;
        this.lr = learningRate;
        
        // Initialize weights randomly (-0.8 to 0.8)
        this.W1 = Array.from({ length: nIn }, () => 
            Array.from({ length: nHid }, () => (Math.random() * 1.6) - 0.8)
        );
        this.B1 = Array(nHid).fill(0);
        
        this.W2 = Array.from({ length: nHid }, () => (Math.random() * 1.6) - 0.8);
        this.B2 = 0;
        
        // Stats
        this.loss = 1.0;
        this.lossHistory = [];
        this.epoch = 0;
        this.correct = 0;
        this.total = 0;
        this.lastOutput = 0.0;
    }

    sigmoid(x) {
        if (x < -60) return 0.0;
        if (x > 60) return 1.0;
        return 1.0 / (1.0 + Math.exp(-x));
    }

    forward(inputs) {
        // Hidden layer
        const hidden = [];
        for (let j = 0; j < this.nHid; j++) {
            let z = this.B1[j];
            for (let i = 0; i < this.nIn; i++) {
                z += inputs[i] * this.W1[i][j];
            }
            hidden.push(this.sigmoid(z));
        }
        
        // Output layer
        let z2 = this.B2;
        for (let j = 0; j < this.nHid; j++) {
            z2 += hidden[j] * this.W2[j];
        }
        
        return { hidden, output: this.sigmoid(z2) };
    }

    train(inputs, target) {
        // 1. Forward pass
        const { hidden, output } = this.forward(inputs);
        
        // 2. Backpropagation
        const dOut = (output - target) * output * (1 - output);
        const dHid = [];
        for (let j = 0; j < this.nHid; j++) {
            dHid.push(dOut * this.W2[j] * hidden[j] * (1 - hidden[j]));
        }
        
        // 3. Update weights (Output layer)
        for (let j = 0; j < this.nHid; j++) {
            this.W2[j] -= this.lr * dOut * hidden[j];
        }
        this.B2 -= this.lr * dOut;
        
        // 4. Update weights (Hidden layer)
        for (let i = 0; i < this.nIn; i++) {
            for (let j = 0; j < this.nHid; j++) {
                this.W1[i][j] -= this.lr * dHid[j] * inputs[i];
            }
        }
        for (let j = 0; j < this.nHid; j++) {
            this.B1[j] -= this.lr * dHid[j];
        }
        
        // 5. Calculate loss and accuracy
        const loss = Math.pow(output - target, 2);
        const prediction = output > 0.5 ? 1 : 0;
        this.correct += (prediction === target) ? 1 : 0;
        this.total += 1;
        
        // Exponential moving average for smooth charting
        this.loss = (this.loss * 0.98) + (loss * 0.02);
        this.lastOutput = output;
        this.epoch += 1;
        
        return loss;
    }

    predict(inputs) {
        return this.forward(inputs).output;
    }

    getAccuracy() {
        if (this.total === 0) return 0;
        return (this.correct / this.total) * 100;
    }
}